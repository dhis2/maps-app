import i18n from '@dhis2/d2-i18n'
import {
    WARNING_NO_GEOMETRY_COORD,
    ERROR_CRITICAL,
    CUSTOM_ALERT,
} from '../constants/alerts.js'
import { getOrgUnitsFromRows } from '../util/analytics.js'
import { parseJsonConfig } from '../util/config.js'
import { toGeoJson } from '../util/map.js'
import {
    getPointItems,
    getPolygonItems,
    getStyledOrgUnits,
    getCoordinateField,
    attachGroupSetGroups,
    attachOrgUnitPaths,
    getMissingOrgUnitId,
    getOrgUnitsWithoutCoordsCount,
    addGroupCountsToLegend,
    loadGroupSetData,
    fetchAssociatedGeometries,
} from '../util/orgUnits.js'
import { GEOFEATURES_QUERY } from '../util/requests.js'

export const applyMissingCoordsCount = async (
    config,
    { engine, orgUnitIds, userId, features, groupSet, legend, alerts }
) => {
    const result = await getOrgUnitsWithoutCoordsCount({
        engine,
        orgUnitIds,
        userId,
        features,
    })
    if (result.error) {
        alerts.push({
            warning: true,
            code: CUSTOM_ALERT,
            message: i18n.t(
                'Could not count org units without a point location'
            ),
        })
        return
    }
    legend.orgUnitsWithoutCoordinatesCount = result.count
    legend.orgUnitsPointOnly = true
    if (result.count > 0) {
        let orgUnitsWithoutCoords = result.missingOrgUnits
        orgUnitsWithoutCoords = await attachOrgUnitPaths(
            orgUnitsWithoutCoords,
            engine,
            getMissingOrgUnitId
        )
        orgUnitsWithoutCoords = await attachGroupSetGroups(
            orgUnitsWithoutCoords,
            engine,
            groupSet
        )
        config.dataWithoutCoords = orgUnitsWithoutCoords
    }
}

const facilityLoader = async ({
    config,
    engine,
    keyAnalysisDisplayProperty,
    userId,
    baseUrl,
}) => {
    const { rows, organisationUnitGroupSet: groupSet, areaRadius } = config
    const includeGroupSets = !!groupSet
    const orgUnits = getOrgUnitsFromRows(rows)
    const orgUnitIds = orgUnits.map((item) => item.id)
    const coordinateField = getCoordinateField(config)

    const name = i18n.t('Facilities')
    const alerts = []

    // Config parsing
    // -----

    const { countFeaturesWithoutCoordinates, unclassifiedLegend } =
        parseJsonConfig(config.config)
    if (countFeaturesWithoutCoordinates) {
        config.countFeaturesWithoutCoordinates = true
    }
    if (unclassifiedLegend) {
        config.unclassifiedLegend = unclassifiedLegend
    }
    delete config.config

    // Data loading
    // -----

    let data
    try {
        data = await engine.query(GEOFEATURES_QUERY, {
            variables: {
                orgUnitIds,
                keyAnalysisDisplayProperty,
                includeGroupSets,
                userId,
            },
        })
    } catch (error) {
        alerts.push({
            critical: true,
            code: ERROR_CRITICAL,
            message: error.message || i18n.t('an error occurred'),
        })
    }

    const features = data?.geoFeatures
        ? toGeoJson(getPointItems(data.geoFeatures))
        : []

    const loadError = await loadGroupSetData(engine, groupSet, includeGroupSets)

    let associatedGeometries
    if (coordinateField) {
        associatedGeometries = await fetchAssociatedGeometries(
            engine,
            {
                orgUnitIds,
                keyAnalysisDisplayProperty,
                includeGroupSets,
                coordinateField,
                userId,
            },
            getPolygonItems
        )

        if (!associatedGeometries?.length) {
            alerts.push({
                code: WARNING_NO_GEOMETRY_COORD,
                message: coordinateField.name,
            })
        }
    }

    // Styling and Legend
    // -----

    const { styledFeatures, legend } = getStyledOrgUnits({
        features,
        groupSet,
        config,
        baseUrl,
    })

    legend.title = name

    if (groupSet?.id) {
        addGroupCountsToLegend(legend.items, styledFeatures, groupSet)
    } else if (legend.items[0]) {
        legend.items[0].count = styledFeatures.length
    }

    if (config.countFeaturesWithoutCoordinates) {
        await applyMissingCoordsCount(config, {
            engine,
            orgUnitIds,
            userId,
            features,
            groupSet,
            legend,
            alerts,
        })
    }

    if (coordinateField) {
        legend.items.push({
            name: coordinateField.name,
            type: 'polygon',
            strokeColor: '#333',
            fillColor: 'rgba(149, 200, 251, 0.5)',
            weight: 0.5,
        })
    }

    if (areaRadius) {
        legend.explanation = [`${areaRadius} ${'m'} ${'buffer'}`]
    }

    if (!styledFeatures.length) {
        alerts.push({
            warning: true,
            code: CUSTOM_ALERT,
            message: i18n.t('No point locations found for selected facilities'),
        })
    }

    return {
        ...config,
        data: styledFeatures,
        associatedGeometries,
        name,
        legend,
        alerts,
        isLoaded: true,
        isLoading: false,
        isExpanded: true,
        isVisible: config.isVisible ?? true,
        loadError,
    }
}

export default facilityLoader
