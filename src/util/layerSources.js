import i18n from '@dhis2/d2-i18n'
import getEarthEngineLayers, {
    earthEngineLayersUpdates,
    getEarthEngineLayer,
} from '../constants/earthEngineLayers/index.js'
import {
    EARTH_ENGINE_LAYER,
    EVENT_LAYER,
    EXTERNAL_LAYER,
    FACILITY_LAYER,
    GEOJSON_URL_LAYER,
    ORG_UNIT_LAYER,
    THEMATIC_LAYER,
    TRACKED_ENTITY_LAYER,
} from '../constants/layers.js'

export const LAYER_SOURCE_ORIGIN_DHIS2 = 'dhis2'
export const LAYER_SOURCE_ORIGIN_EARTH_ENGINE = 'earthEngine'
export const LAYER_SOURCE_ORIGIN_EXTERNAL = 'external'

// Pinned for users who never changed their pins
export const DEFAULT_PINNED_LAYER_SOURCE_IDS = [
    THEMATIC_LAYER,
    EVENT_LAYER,
    TRACKED_ENTITY_LAYER,
    FACILITY_LAYER,
    ORG_UNIT_LAYER,
]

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
    managedLayerSources = []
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

// Earth Engine datasets keep their pins when an app update renames them
export const getStoredPinnedIds = (storedIds) =>
    Array.isArray(storedIds)
        ? storedIds.map((id) => earthEngineLayersUpdates[id] ?? id)
        : DEFAULT_PINNED_LAYER_SOURCE_IDS

// Pinned layer sources in pin order, the others in catalogue order.
// Pins of layer sources that are not available are left out.
export const splitPinnedLayerSources = (layerSources, pinnedIds) => {
    const layerSourcesById = new Map(
        layerSources.map((layer) => [getLayerSourceId(layer), layer])
    )
    const pinnedIdSet = new Set(pinnedIds)
    return {
        pinned: pinnedIds.map((id) => layerSourcesById.get(id)).filter(Boolean),
        unpinned: layerSources.filter(
            (layer) => !pinnedIdSet.has(getLayerSourceId(layer))
        ),
    }
}

export const togglePinnedId = (pinnedIds, id) =>
    pinnedIds.includes(id)
        ? pinnedIds.filter((pinnedId) => pinnedId !== id)
        : [...pinnedIds, id]

// Dropping a tile on another puts it in that tile's place
export const movePinnedId = (pinnedIds, id, targetId) => {
    const targetIndex = pinnedIds.indexOf(targetId)
    if (!pinnedIds.includes(id) || targetIndex === -1) {
        return pinnedIds
    }
    const ids = pinnedIds.filter((pinnedId) => pinnedId !== id)
    ids.splice(targetIndex, 0, id)
    return ids
}

export const getStoredDisabledIds = (storedIds) =>
    Array.isArray(storedIds) ? storedIds : []

// DHIS2 layer types and external layers an admin turned off are left out
export const excludeDisabledLayerSources = (layerSources, disabledIds = []) => {
    const disabledIdSet = new Set(disabledIds)
    return layerSources.filter(
        (layer) => !disabledIdSet.has(getManagedLayerSourceId(layer))
    )
}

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

// The catalogue lists DHIS2 layer types, then Earth Engine, then external layers
export const SORT_BY_TYPE = 'type'
export const SORT_BY_NAME_ASC = 'nameAsc'
export const SORT_BY_NAME_DESC = 'nameDesc'

const nameCollator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
})

export const sortLayerSources = (layers, sortBy = SORT_BY_TYPE) => {
    if (sortBy === SORT_BY_TYPE) {
        return layers
    }
    const sorted = [...layers].sort((a, b) =>
        nameCollator.compare(getLayerSourceLabel(a), getLayerSourceLabel(b))
    )
    return sortBy === SORT_BY_NAME_DESC ? sorted.reverse() : sorted
}

export const getOriginLabel = (origin) =>
    ({
        [LAYER_SOURCE_ORIGIN_DHIS2]: i18n.t('DHIS2'),
        [LAYER_SOURCE_ORIGIN_EARTH_ENGINE]: i18n.t('Earth Engine'),
        [LAYER_SOURCE_ORIGIN_EXTERNAL]: i18n.t('External'),
    }[origin])

export const getLayerSourceOriginLabel = (entry) =>
    getOriginLabel(getLayerSourceOrigin(entry))

// The Manage dialog's sections: layer types in tile order, the others by name
export const groupLayerSourcesByOrigin = (
    defaultLayerSources,
    earthEngineLayers
) => {
    const byName = (a, b) =>
        nameCollator.compare(getLayerSourceLabel(a), getLayerSourceLabel(b))
    const ofOrigin = (origin) =>
        defaultLayerSources.filter(
            (layer) => getLayerSourceOrigin(layer) === origin
        )
    return [
        {
            origin: LAYER_SOURCE_ORIGIN_DHIS2,
            layerSources: ofOrigin(LAYER_SOURCE_ORIGIN_DHIS2),
        },
        {
            origin: LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
            layerSources: [...earthEngineLayers].sort(byName),
        },
        {
            origin: LAYER_SOURCE_ORIGIN_EXTERNAL,
            layerSources: ofOrigin(LAYER_SOURCE_ORIGIN_EXTERNAL).sort(byName),
        },
    ].filter(({ layerSources }) => layerSources.length > 0)
}

export const LAYER_SOURCE_FILTER_ALL = 'all'
export const LAYER_SOURCE_STATUS_ENABLED = 'enabled'
export const LAYER_SOURCE_STATUS_DISABLED = 'disabled'

// The Manage dialog's sections narrowed by its search, Type and Status; isEnabled(origin, layer)
export const filterLayerSourceSections = (
    sections,
    { search, origin, status, isEnabled }
) => {
    const matchesStatus = (sectionOrigin, layer) =>
        status === LAYER_SOURCE_FILTER_ALL ||
        isEnabled(sectionOrigin, layer) ===
            (status === LAYER_SOURCE_STATUS_ENABLED)

    return sections
        .filter(
            (section) =>
                origin === LAYER_SOURCE_FILTER_ALL || section.origin === origin
        )
        .map((section) => ({
            ...section,
            layerSources: section.layerSources.filter(
                (layer) =>
                    matchesLayerSourceFilter(layer, search) &&
                    matchesStatus(section.origin, layer)
            ),
        }))
        .filter(({ layerSources }) => layerSources.length > 0)
}

export const isWebLink = (url) => /^https?:\/\//i.test(url ?? '')

export const getGroupedLayerNames = (entry) =>
    (entry?.items ?? []).flatMap((item) =>
        item.items ? getGroupedLayerNames(item) : [item.name]
    )

// The Earth Engine dataset ids an Add layer entry stands for
export const getEarthEngineLayerIds = (entry) =>
    entry?.items
        ? entry.items.flatMap((item) =>
              item.items ? getEarthEngineLayerIds(item) : [item.layerId]
          )
        : [entry?.layerId]

// The datasets of a group, by sub-group when it has some (Precipitation: CHIRPS, ERA5)
export const getEarthEngineDatasetGroups = (entry) =>
    (entry.items.some((item) => item.items)
        ? entry.items
        : [{ id: entry.id, items: entry.items }]
    ).map(({ id, items }) => ({ id, name: items[0].sourceDataset, items }))

// The link is typed by an admin: only web pages may open from it
export const getLayerSourceLink = (entry) =>
    isWebLink(entry?.descriptionUrl) ? entry.descriptionUrl : undefined

// Layer types link to the Maps user guide, external layers to a page an admin chose
export const getLayerSourceLinkLabel = (entry) =>
    getLayerSourceOrigin(entry) === LAYER_SOURCE_ORIGIN_DHIS2
        ? i18n.t('Open user guide')
        : i18n.t('More information')

export const getLayerSourceDataTest = (label) =>
    `addlayeritem-${label.toLowerCase().replaceAll(/\s/g, '_')}`
