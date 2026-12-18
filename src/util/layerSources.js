import i18n from '@dhis2/d2-i18n'
import getEarthEngineLayers, {
    getEarthEngineLayer,
} from '../constants/earthEngineLayers/index.js'
import {
    EARTH_ENGINE_LAYER,
    EXTERNAL_LAYER,
    GEOJSON_LAYER,
    GEOJSON_URL_LAYER,
    TILE_LAYER,
    VECTOR_STYLE,
    WMS_LAYER,
} from '../constants/layers.js'
import { EE_DAILY, EE_MONTHLY, EE_WEEKLY } from '../constants/periods.js'

export const LAYER_SOURCE_ORIGIN_DHIS2 = 'dhis2'
export const LAYER_SOURCE_ORIGIN_EARTH_ENGINE = 'earthEngine'
export const LAYER_SOURCE_ORIGIN_EXTERNAL = 'external'

export const resolveGroupKey = (layer) => {
    return (
        layer?.grouping?.group.id ?? // If part of a group, use the group's ID ('population', 'temperature').
        layer?.layerId ?? // Else if single ee layer, use its layerId ('USGS/SRTMGL1_003').
        layer?.config?.id ?? // Else if external/custom layer, use config.id ('suB1SFdc6RD').
        layer?.layer // Else fallback to layer ('thematic', 'event').
    )
}

export const getLayerSourceGrouping = (layerId, layers = []) => {
    const grouping = {}
    const dataset = getEarthEngineLayer(layerId)
    if (!dataset?.grouping?.group) {
        return grouping
    }
    const { id: groupId, type: groupType } = dataset.grouping.group
    const { id: subGroupId, type: subGroupType } =
        dataset.grouping.subGroup || {}

    const mappedLayers = layers.map(getEarthEngineLayer).filter(Boolean)
    const allSources = mappedLayers.find(
        ({ layerId }) => layerId === dataset.layerId
    )
        ? mappedLayers
        : [dataset, ...mappedLayers]
    const grouped = groupLayerSources(allSources)

    const group = grouped.find((g) => g.id === groupId)
    grouping[groupType] = {
        id: subGroupId ?? layerId,
        group: group,
    }
    if (group) {
        const subGroup = group.items.find((sg) => sg.id === subGroupId)
        grouping[subGroupType] = { id: layerId, group: subGroup }
    }
    return grouping
}

const ensureGroup = (groups, layer) => {
    const g = layer.grouping.group
    if (!groups[g.id]) {
        groups[g.id] = { ...g, items: [] }
    }
    return groups[g.id]
}

const ensureSubGroup = (group, layer) => {
    const g = layer.grouping.subGroup || {}
    const subId = g.id || '__default__'
    let subGroup = group.items.find((sg) => sg.id === subId)
    if (!subGroup) {
        subGroup = { ...g, id: subId, items: [] }
        group.items.push(subGroup)
    }
    return subGroup
}

const addLayer = (subGroup, layer) => {
    if (!subGroup.items.some((l) => l.layerId === layer.layerId)) {
        subGroup.items.push({ id: layer.layerId, ...layer })
    }
}

const simplifyDefaultSubGroups = (groups) => {
    return groups.map((group) => {
        if (group.items?.length === 1 && group.items[0].id === '__default__') {
            group.items = group.items[0].items
        }
        return group
    })
}

export const groupLayerSources = (layers) => {
    const groups = {}
    for (const layer of layers) {
        const g = layer.grouping
        if (!g) {
            groups[resolveGroupKey(layer)] = { ...layer }
            continue
        }
        const group = ensureGroup(groups, layer)
        const subGroup = ensureSubGroup(group, layer)
        addLayer(subGroup, layer)
    }

    let groupedArray = Object.values(groups)
    groupedArray = simplifyDefaultSubGroups(groupedArray)

    return groupedArray
}

export const includeEarthEngineLayers = (
    defaultLayerSources,
    managedLayerSources
) => {
    // Earth Engine layers that are added to this DHIS2 instance
    const managedEarthEngineLayers = getEarthEngineLayers().filter(
        (l) => !l.legacy && managedLayerSources.includes(l.layerId)
    )

    // Make copy before slicing below
    const layerSources = [...defaultLayerSources]

    // Insert Earth Engine layers before external layers
    layerSources.splice(5, 0, ...managedEarthEngineLayers)

    return layerSources
}

// Id of an entry in the Add layer list, where Earth Engine layers are grouped
export const getLayerSourceId = (entry) => entry?.id ?? resolveGroupKey(entry)

// Id of a single layer source, as stored in the managed layer sources
export const getManagedLayerSourceId = (entry) =>
    entry?.layerId ?? entry?.config?.id ?? entry?.layer ?? entry?.id

export const getLayerSourceOrigin = (entry) => {
    if (entry?.items || entry?.layer === EARTH_ENGINE_LAYER) {
        return LAYER_SOURCE_ORIGIN_EARTH_ENGINE
    }
    if (entry?.layer === EXTERNAL_LAYER || entry?.layer === GEOJSON_URL_LAYER) {
        return LAYER_SOURCE_ORIGIN_EXTERNAL
    }
    return LAYER_SOURCE_ORIGIN_DHIS2
}

export const getLayerSourceLabel = (entry) => entry?.name || entry?.type || ''

// A group without a description of its own takes its first layer's texts
const getDescribedLayerSource = (entry) =>
    entry?.description
        ? entry
        : findFirstLayer(entry, (layer) => layer.description)

export const getLayerSourceDescription = (entry) =>
    getDescribedLayerSource(entry)?.description ?? ''

export const getLayerSourceDescriptionWithComplement = (entry) => {
    const described = getDescribedLayerSource(entry)
    return [described?.description, described?.descriptionComplement]
        .filter(Boolean)
        .join(' ')
}

const findFirstLayer = (entry, predicate) => {
    for (const item of entry?.items ?? []) {
        if (predicate(item)) {
            return item
        }
        const nested = findFirstLayer(item, predicate)
        if (nested) {
            return nested
        }
    }
}

const getSearchableText = (entry) =>
    [
        getLayerSourceLabel(entry),
        getLayerSourceOriginLabel(entry),
        getLayerSourceDescription(entry),
        ...(entry?.items ?? []).map(getSearchableText),
    ]
        .filter(Boolean)
        .join(' ')

export const matchesLayerSourceFilter = (entry, filter = '') => {
    const words = filter.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) {
        return true
    }
    const text = getSearchableText(entry).toLowerCase()
    return words.every((word) => text.includes(word))
}

export const getLayerSourceOriginLabel = (entry) =>
    ({
        [LAYER_SOURCE_ORIGIN_EARTH_ENGINE]: i18n.t('Earth Engine'),
        [LAYER_SOURCE_ORIGIN_EXTERNAL]: i18n.t('External'),
    }[getLayerSourceOrigin(entry)])

const getMapServiceLabel = ({ type, tms }) =>
    ({
        [WMS_LAYER]: 'WMS',
        [TILE_LAYER]: tms ? 'TMS' : 'XYZ',
        [VECTOR_STYLE]: i18n.t('Vector style'),
        [GEOJSON_LAYER]: 'GeoJSON',
    }[type])

const isWebLink = (url) => /^https?:\/\//i.test(url ?? '')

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

const getEarthEngineFacts = (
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

const getExternalFacts = ({ config = {} }) => {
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

export const getLayerSourceFacts = (entry) => {
    let facts = []
    if (entry?.layer === EARTH_ENGINE_LAYER) {
        facts = getEarthEngineFacts(entry)
    } else if (getLayerSourceOrigin(entry) === LAYER_SOURCE_ORIGIN_EXTERNAL) {
        facts = getExternalFacts(entry)
    }
    return facts.filter(({ value }) => value)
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

// The layers of a dataset share their facts apart from the period, so they
// share one table, linked to the catalog page of the first layer
const getDatasetFacts = (layers) =>
    getEarthEngineFacts(
        layers[0],
        layers.length > 1 ? getPeriodList(layers) : undefined
    ).filter(({ value }) => value)

// One table per dataset of a group, named after its sub-group if it has one
export const getLayerSourceFactTables = (entry) => {
    if (!entry?.items) {
        const facts = getLayerSourceFacts(entry)
        return facts.length ? [{ facts }] : []
    }
    const datasets = entry.items.some((item) => item.items)
        ? entry.items
        : [{ items: entry.items }]
    return datasets.map(({ name, items }) => ({
        name,
        facts: getDatasetFacts(items),
    }))
}

export const getGroupedLayerNames = (entry) =>
    (entry?.items ?? []).flatMap((item) =>
        item.items ? getGroupedLayerNames(item) : [item.name]
    )

// The link is typed by an admin: only web pages may open from it
export const getLayerSourceLink = (entry) =>
    isWebLink(entry?.descriptionUrl) ? entry.descriptionUrl : undefined

export const getLayerSourceDataTest = (label) =>
    `addlayeritem-${label.toLowerCase().replaceAll(/\s/g, '_')}`
