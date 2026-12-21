import {
    SORT_ASCENDING,
    SORT_DESCENDING,
    TYPE_NUMBER,
    TYPE_DATE,
    TYPE_DATETIME,
    TYPE_TIME,
    FILTER_TEXT,
    FILTER_NUMBER,
    FILTER_DATE,
    FILTER_TIME,
    RENDERER_BOOLEAN,
    RENDERER_COLOR,
    RENDERER_EVENT_STATUS,
    RENDERER_GEOMETRY,
    RENDERER_ICON,
    RENDERER_ORG_UNIT,
    RENDERER_ORG_UNIT_NAME,
    ORG_UNIT_ID_DATA_KEY,
    ORG_UNIT_LEVEL_DATA_KEY,
} from '../constants/dataTable.js'
import {
    DATA_TABLE_LAYER_TYPES,
    EARTH_ENGINE_LAYER,
    EVENT_LAYER,
} from '../constants/layers.js'

// A server-clustered event layer has a table, with a button to load its rows
export const hasDataTableData = (layer) =>
    (layer.layer === EVENT_LAYER && !!layer.serverCluster) ||
    (!!layer.data &&
        (layer.layer !== EARTH_ENGINE_LAYER ||
            layer.aggregationType?.length > 0))

export const isDataTableOpen = ({ activeLayerId, isPanelVisible }) =>
    isPanelVisible && !!activeLayerId

export const getActiveDataTableLayerId = ({ activeLayerId }) => activeLayerId

// Every layer of a type with a table, loaded or not: an empty, loading or failed
// layer's table says why it has no rows
export const getDataTableLayers = (mapViews) =>
    mapViews.filter((layer) => DATA_TABLE_LAYER_TYPES.includes(layer.layer))

export const isFilterable = (type) => !!type

const FILTER_TYPE_BY_COLUMN_TYPE = {
    [TYPE_NUMBER]: FILTER_NUMBER,
    [TYPE_DATE]: FILTER_DATE,
    [TYPE_DATETIME]: FILTER_DATE,
    [TYPE_TIME]: FILTER_TIME,
}

const NAMED_VALUE_RENDERERS = new Set([
    RENDERER_ORG_UNIT,
    RENDERER_ORG_UNIT_NAME,
    RENDERER_BOOLEAN,
    RENDERER_EVENT_STATUS,
    RENDERER_ICON,
])

// Columns whose cells show a name for the stored value: org units, option sets, Yes/no, event status, icons
export const isNamedValueColumn = ({ renderer, optionSet }) =>
    NAMED_VALUE_RENDERERS.has(renderer) || !!optionSet

const PRESET_VALUE_RENDERERS = new Set([
    RENDERER_BOOLEAN,
    RENDERER_EVENT_STATUS,
    RENDERER_GEOMETRY,
    RENDERER_COLOR,
    RENDERER_ICON,
])

const PRESET_VALUE_DATA_KEYS = new Set([
    'legend',
    'range',
    'group',
    ORG_UNIT_LEVEL_DATA_KEY,
])

// Columns of preset values, whose filter opens on "is one of": option sets, Yes/no, event status,
// geometry types, legend classes, groups, levels, colors and icons
export const isPresetValueColumn = ({ dataKey, renderer, optionSet }) =>
    !!optionSet ||
    PRESET_VALUE_RENDERERS.has(renderer) ||
    PRESET_VALUE_DATA_KEYS.has(dataKey)

const LIST_ONLY_RENDERERS = new Set([RENDERER_COLOR, RENDERER_ICON])

// Colors and icons can only be picked from the column's list of values
export const isListOnlyColumn = ({ renderer }) =>
    LIST_ONLY_RENDERERS.has(renderer)

// Ids and color codes, shown in a monospace font in cells and value lists
export const isMonospaceColumn = ({ dataKey, renderer }) =>
    dataKey === 'id' ||
    dataKey === ORG_UNIT_ID_DATA_KEY ||
    renderer === RENDERER_COLOR

// The kind of condition that fits a column's values; text for the others, org units included
export const getFilterType = ({ type }) =>
    FILTER_TYPE_BY_COLUMN_TYPE[type] ?? FILTER_TEXT

export const shouldClearFeatureHighlight = (event) =>
    event.relatedTarget?.tagName !== 'TD'

export const getNextSorting = (name, { sortField, sortDirection }) => {
    if (name !== sortField) {
        return { sortField: name, sortDirection: SORT_ASCENDING }
    }
    if (sortDirection === SORT_ASCENDING) {
        return { sortField: name, sortDirection: SORT_DESCENDING }
    }
    return { sortField: null, sortDirection: SORT_ASCENDING }
}

export const getRowId = (row) =>
    row.find((r) => r.dataKey === 'id')?.value || row[0]?.itemId

// The row of the feature highlighted from the map, the table or a popup
export const isHighlightedRow = ({ feature, rowId, layerId }) =>
    !!rowId && feature?.id === rowId && feature?.layerId === layerId

export const hasActiveDataTableFilters = ({ dataFilters }) =>
    Object.keys(dataFilters ?? {}).length > 0

export const buildFeatureIndex = (data) => {
    const index = new Map()
    data?.forEach((f) => {
        const id = f.properties?.id ?? f.id
        if (id != null) {
            index.set(id, f)
        }
    })
    return index
}

export const getPanelHeights = ({
    windowHeight,
    dataTableHeight,
    isCollapsed,
    headerHeight,
    toolbarHeight,
    controlsHeight,
}) => {
    const maxHeight = windowHeight - headerHeight - toolbarHeight
    const tableHeight = Math.min(dataTableHeight, maxHeight)
    return {
        maxHeight,
        collapsedHeight: controlsHeight,
        displayHeight: isCollapsed ? controlsHeight : tableHeight,
    }
}
