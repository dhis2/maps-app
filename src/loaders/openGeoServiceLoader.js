import i18n from '@dhis2/d2-i18n'
import { rasterStyle } from 'open-geo-service'
import {
    CUSTOM_ALERT,
    ERROR_CRITICAL,
    WARNING_NO_OU_COORD,
} from '../constants/alerts.js'
import { getOrgUnitsFromRows } from '../util/analytics.js'
import { parseJsonConfig } from '../util/config.js'
import { toGeoJson } from '../util/map.js'
import {
    fetchCollection,
    fetchOpenGeoServiceUrl,
    fetchStyle,
    getDefaultSelection,
    getDimensions,
    getGeoService,
    getRenderOptions,
    getSelectionName,
    getVectorColor,
    getVectorOptions,
    isVectorCollection,
} from '../util/openGeoService.js'
import {
    addPointValues,
    fetchValueTable,
    getOrgUnitValues,
} from '../util/openGeoServiceValues.js'
import { GEOFEATURES_QUERY } from '../util/requests.js'
import { createLegend } from './earthEngineLoader.js'

const LEGEND_CLASSES = 7

// Legend items: one per class of a categorical raster, else ranges over its value range
const getLegendItems = (collection, keyAnalysisDigitGroupSeparator) => {
    const { classes, classColours, colormap, clim } = rasterStyle(collection)
    if (classes.length) {
        return classes.map((entry, i) => ({
            value: entry.value,
            name:
                entry.description ||
                entry.title ||
                entry.name ||
                String(entry.value),
            color: classColours[i],
        }))
    }
    const palette = Array.from(
        { length: LEGEND_CLASSES },
        (_, i) =>
            colormap[
                Math.round((i * (colormap.length - 1)) / (LEGEND_CLASSES - 1))
            ]
    )
    return createLegend(
        { min: clim[0], max: clim[1], palette },
        false,
        keyAnalysisDigitGroupSeparator
    )
}

// The org units chosen in the layer dialog, with their geometries, as the Earth Engine layer loads them
const fetchOrgUnitFeatures = async ({
    engine,
    rows,
    keyAnalysisDisplayProperty,
    userId,
}) => {
    const orgUnits = getOrgUnitsFromRows(rows)
    if (!orgUnits?.length) {
        return null
    }
    const { geoFeatures } = await engine.query(GEOFEATURES_QUERY, {
        variables: {
            orgUnitIds: orgUnits.map((item) => item.id),
            keyAnalysisDisplayProperty,
            userId,
        },
    })
    return geoFeatures ? toGeoJson(geoFeatures) : []
}

const openGeoServiceLoader = async ({
    config: layer,
    engine,
    keyAnalysisDisplayProperty,
    keyAnalysisDigitGroupSeparator,
    userId,
}) => {
    // Saved maps store the config as a JSON string
    const config =
        typeof layer.config === 'string'
            ? parseJsonConfig(layer.config)
            : { ...layer.config }
    const { datasetId } = config

    const onError = (message) => ({
        ...layer,
        config,
        alerts: [
            {
                code: CUSTOM_ALERT,
                critical: true,
                message: `${layer.name || datasetId}: ${message}`,
            },
        ],
        isLoaded: true,
        isLoading: false,
    })

    const url = await fetchOpenGeoServiceUrl(engine)

    let collection

    try {
        collection = await fetchCollection(url, datasetId)
    } catch {
        return onError(
            i18n.t('The dataset is not available from {{url}}', { url })
        )
    }

    const name = collection.title || datasetId
    const legendSource = {
        title: name,
        description: collection.description,
        source: 'Open Geo Service',
        sourceUrl: `${url}/datasets/${encodeURIComponent(datasetId)}`,
    }

    // A vector collection is drawn from its vector tiles, with the style GeoService publishes
    if (isVectorCollection(collection)) {
        let style
        try {
            style = await fetchStyle(url, collection)
        } catch {
            return onError(
                i18n.t('The map style of the dataset is not available')
            )
        }
        const render = getVectorOptions(collection, style)
        return {
            ...layer,
            name,
            config,
            render,
            legend: {
                ...legendSource,
                items: [
                    {
                        color: getVectorColor(style),
                        name: i18n.t('{{count}} features', {
                            count: render.featureCount ?? 0,
                        }),
                    },
                ],
            },
            isLoaded: true,
            isLoading: false,
            isExpanded: true,
        }
    }

    const dimensions = getDimensions(collection)
    const selection = {
        ...getDefaultSelection(dimensions),
        ...config.selection,
    }
    const render = {
        ...getRenderOptions(collection, dimensions, selection),
        url,
    }
    const classes = rasterStyle(collection).classes
    const alerts = []

    // Org units over the raster, with their values read from the table computed from it
    let data
    let aggregationType
    let orgUnitValues
    try {
        const features = await fetchOrgUnitFeatures({
            engine,
            rows: layer.rows,
            keyAnalysisDisplayProperty,
            userId,
        })
        if (features && !features.length) {
            alerts.push({
                code: WARNING_NO_OU_COORD,
                message: i18n.t('Open Geo Service layer'),
            })
        }
        if (features?.length) {
            data = features
            const service = getGeoService(url)
            const table = await fetchValueTable(service, collection)
            if (table) {
                const time = dimensions.find((dim) => dim.isTemporal)
                const result = getOrgUnitValues({
                    table,
                    rows: await service.rows(table),
                    period: time ? selection[time.key] : undefined,
                    classes,
                })
                aggregationType = result.aggregationType
                orgUnitValues = await addPointValues({
                    service,
                    collection,
                    states: render.states,
                    features,
                    values: result.values,
                    aggregationType,
                })
            } else {
                alerts.push({
                    code: CUSTOM_ALERT,
                    warning: true,
                    message: i18n.t(
                        '{{name}}: no values per org unit are published for this dataset',
                        { name }
                    ),
                })
            }
        }
    } catch (error) {
        alerts.push({
            code: ERROR_CRITICAL,
            message: error.message || String(error),
        })
    }

    const legend = {
        ...legendSource,
        period: getSelectionName(dimensions, selection),
        // "1" is the unit of a dimensionless value, such as a class code: nothing to show
        unit: render.unit === '1' ? undefined : render.unit,
        items: getLegendItems(collection, keyAnalysisDigitGroupSeparator),
    }

    return {
        ...layer,
        name,
        // A dimension without a saved value follows the latest data
        config,
        dimensions,
        render,
        legend,
        data,
        aggregationType,
        orgUnitValues,
        alerts,
        isLoaded: true,
        isLoading: false,
        isExpanded: true,
    }
}

export default openGeoServiceLoader
