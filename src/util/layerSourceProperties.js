import i18n from '@dhis2/d2-i18n'
import {
    EARTH_ENGINE_LAYER,
    EVENT_LAYER,
    FACILITY_LAYER,
    GEOJSON_LAYER,
    ORG_UNIT_LAYER,
    THEMATIC_LAYER,
    TILE_LAYER,
    TRACKED_ENTITY_LAYER,
    VECTOR_STYLE,
    WMS_LAYER,
} from '../constants/layers.js'
import { EE_DAILY, EE_MONTHLY, EE_WEEKLY } from '../constants/periods.js'
import {
    getEarthEngineDatasetGroups,
    getLayerSourceOrigin,
    isWebLink,
    LAYER_SOURCE_ORIGIN_DHIS2,
    LAYER_SOURCE_ORIGIN_EXTERNAL,
} from './layerSources.js'

const getMapServiceLabel = ({ type, tms }) =>
    ({
        [WMS_LAYER]: 'WMS',
        [TILE_LAYER]: tms ? 'TMS' : 'XYZ',
        [VECTOR_STYLE]: i18n.t('Vector style'),
        [GEOJSON_LAYER]: 'GeoJSON',
    }[type])

// The attribution is HTML for the map; a parsed document runs none of it
const parseAttribution = (html) => {
    if (!html) {
        return {}
    }
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const href = doc.querySelector('a')?.getAttribute('href')
    return {
        text: doc.body.textContent.trim(),
        url: isWebLink(href) ? href : undefined,
    }
}

const getEarthEngineProperties = (
    { unit, resolution = {}, source, sourceUrl },
    temporalResolution = resolution.temporal
) => [
    // Same labels as the Earth Engine layer dialog
    { label: i18n.t('Unit'), value: unit },
    { label: i18n.t('Spatial resolution'), value: resolution.spatial },
    { label: i18n.t('Temporal resolution'), value: temporalResolution },
    {
        label: i18n.t('Temporal coverage'),
        value: resolution.temporalCoverage,
    },
    { label: i18n.t('Source'), value: source, url: sourceUrl },
]

const getUrlHost = (url) => {
    try {
        return new URL(url).host
    } catch {
        return undefined
    }
}

const getExternalProperties = ({ config = {} }) => {
    const attribution = parseAttribution(config.attribution)
    return [
        { label: i18n.t('Service'), value: getMapServiceLabel(config) },
        {
            label: i18n.t('Source'),
            value: attribution.text || getUrlHost(config.url),
            url: attribution.url,
        },
    ]
}

// The tabs of the layer dialog that differ between layer types, in its order,
// then where the data comes from
const getLayerTypeRows = () => [
    { key: 'data', label: i18n.t('Data') },
    { key: 'relationships', label: i18n.t('Relationships') },
    { key: 'period', label: i18n.t('Period') },
    { key: 'filter', label: i18n.t('Filter') },
    { key: 'style', label: i18n.t('Style') },
    { key: 'source', label: i18n.t('Source') },
]

const getLayerTypeValues = (layer) => {
    const analytics = i18n.t('Analytics tables')
    return {
        [THEMATIC_LAYER]: {
            data: i18n.t(
                'Indicators, data elements, data sets, event data items, program indicators, calculations'
            ),
            period: i18n.t(
                'Presets or start-end dates, shown as one map, a timeline or split maps'
            ),
            filter: i18n.t('Categories, group sets'),
            style: i18n.t('Choropleth, bubble map, labels'),
            source: analytics,
        },
        [EVENT_LAYER]: {
            data: i18n.t('Program, stage, coordinate field, event status'),
            period: i18n.t('Presets or start-end dates'),
            filter: i18n.t('Data values'),
            style: i18n.t(
                'Grouped or single events, colors by data item, labels, buffer'
            ),
            source: analytics,
        },
        [TRACKED_ENTITY_LAYER]: {
            data: i18n.t('Tracked entity type, program'),
            relationships: i18n.t('Lines between related tracked entities'),
            period: i18n.t('Start-end dates, by last update or enrollment'),
            style: i18n.t('Color, point size, buffer'),
            source: i18n.t(
                'Analytics tables or captured data, depending on the options'
            ),
        },
        [FACILITY_LAYER]: {
            style: i18n.t('Group set icons, labels, buffer'),
            source: i18n.t('Organisation units'),
        },
        [ORG_UNIT_LAYER]: {
            style: i18n.t('Group set colors, labels'),
            source: i18n.t('Organisation units'),
        },
    }[layer]
}

const getLayerTypeProperties = ({ layer }) => {
    const values = getLayerTypeValues(layer) ?? {}
    return getLayerTypeRows().map(({ key, label }) => ({
        label,
        value: values[key],
    }))
}

export const getLayerSourceProperties = (entry) => {
    let properties = []
    const origin = getLayerSourceOrigin(entry)
    if (entry?.layer === EARTH_ENGINE_LAYER) {
        properties = getEarthEngineProperties(entry)
    } else if (origin === LAYER_SOURCE_ORIGIN_EXTERNAL) {
        properties = getExternalProperties(entry)
    } else if (origin === LAYER_SOURCE_ORIGIN_DHIS2) {
        properties = getLayerTypeProperties(entry)
    }
    return properties.filter(({ value }) => value)
}

export const getEarthEnginePeriodLabel = ({ periodType, resolution }) =>
    ({
        [EE_DAILY]: i18n.t('Daily'),
        [EE_WEEKLY]: i18n.t('Weekly'),
        [EE_MONTHLY]: i18n.t('Monthly'),
    }[periodType] ?? resolution?.temporal)

const getPeriodList = (layers) =>
    [...new Set(layers.map(getEarthEnginePeriodLabel))]
        .map((label, index) => (index ? label.toLocaleLowerCase() : label))
        .join(', ')

// The layers of a dataset share their properties apart from the period, so
// they share one table, linked to the catalog page of the first layer
const getDatasetProperties = (layers) =>
    getEarthEngineProperties(
        layers[0],
        layers.length > 1 ? getPeriodList(layers) : undefined
    ).filter(({ value }) => value)

// One table per dataset, named after it (ERA5, CHIRPS)
export const getLayerSourcePropertyTables = (entry) => {
    if (!entry?.items) {
        const properties = getLayerSourceProperties(entry)
        return properties.length
            ? [{ name: entry.sourceDataset, properties }]
            : []
    }
    return getEarthEngineDatasetGroups(entry).map(({ name, items }) => ({
        name,
        properties: getDatasetProperties(items),
    }))
}

const joinValues = (values) => values.filter(Boolean).join(' · ')

const getDatasetValues = (layers) => [
    getPeriodList(layers),
    layers[0].resolution?.spatial,
    layers[0].resolution?.temporalCoverage,
]

// The short values of the details' tables, one line per table, without labels
export const getLayerSourcePropertyLines = (entry) => {
    let lines = []
    const origin = getLayerSourceOrigin(entry)
    if (entry?.items) {
        lines = getEarthEngineDatasetGroups(entry).map(({ name, items }) =>
            joinValues([name, ...getDatasetValues(items)])
        )
    } else if (entry?.layer === EARTH_ENGINE_LAYER) {
        lines = [
            joinValues([entry.sourceDataset, ...getDatasetValues([entry])]),
        ]
    } else if (origin === LAYER_SOURCE_ORIGIN_EXTERNAL) {
        lines = [joinValues(getExternalProperties(entry).map((p) => p.value))]
    } else if (origin === LAYER_SOURCE_ORIGIN_DHIS2) {
        lines = [joinValues([getLayerTypeValues(entry.layer)?.source])]
    }
    return lines.filter(Boolean)
}
