import i18n from '@dhis2/d2-i18n'
import {
    EARTH_ENGINE_LAYER,
    GEOJSON_LAYER,
    TILE_LAYER,
    VECTOR_STYLE,
    WMS_LAYER,
} from '../constants/layers.js'
import { EE_DAILY, EE_MONTHLY, EE_WEEKLY } from '../constants/periods.js'
import {
    getLayerSourceOrigin,
    isWebLink,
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

export const getLayerSourceProperties = (entry) => {
    let properties = []
    if (entry?.layer === EARTH_ENGINE_LAYER) {
        properties = getEarthEngineProperties(entry)
    } else if (getLayerSourceOrigin(entry) === LAYER_SOURCE_ORIGIN_EXTERNAL) {
        properties = getExternalProperties(entry)
    }
    return properties.filter(({ value }) => value)
}

const getEarthEnginePeriodLabel = ({ periodType, resolution }) =>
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

// One table per dataset of a group, named after its sub-group if it has one
export const getLayerSourcePropertyTables = (entry) => {
    if (!entry?.items) {
        const properties = getLayerSourceProperties(entry)
        return properties.length ? [{ properties }] : []
    }
    const datasets = entry.items.some((item) => item.items)
        ? entry.items
        : [{ items: entry.items }]
    return datasets.map(({ name, items }) => ({
        name,
        properties: getDatasetProperties(items),
    }))
}
