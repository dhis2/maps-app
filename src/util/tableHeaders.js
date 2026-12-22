import i18n from '@dhis2/d2-i18n'
import {
    RENDERER_COLOR,
    RENDERER_ICON,
    RENDERER_DATE,
    RENDERER_ORG_UNIT,
    RENDERER_ORG_UNIT_NAME,
    RENDERER_BOOLEAN,
    RENDERER_EVENT_STATUS,
    RENDERER_GEOMETRY,
    TYPE_NUMBER,
    TYPE_STRING,
    TYPE_DATE,
    TYPE_DATETIME,
    TYPE_TIME,
    TYPE_ORG_UNIT,
    ORG_UNIT_PATH_DATA_KEY,
    ORG_UNIT_DATA_KEY,
    ORG_UNIT_ID_DATA_KEY,
    ORG_UNIT_LEVEL_DATA_KEY,
    getPeriodDataKey,
} from '../constants/dataTable.js'
import {
    EVENT_LAYER,
    THEMATIC_LAYER,
    ORG_UNIT_LAYER,
    EARTH_ENGINE_LAYER,
    FACILITY_LAYER,
    GEOJSON_URL_LAYER,
    RENDERING_STRATEGY_SINGLE,
    RENDERING_STRATEGY_TIMELINE,
} from '../constants/layers.js'
import {
    numberValueTypes,
    dateValueTypes,
    datetimeValueTypes,
    timeValueTypes,
    ouValueTypes,
    booleanValueTypes,
} from '../constants/valueTypes.js'
import { hasClasses } from './earthEngine.js'
import { getGeojsonDisplayData } from './geojson.js'
import { getRoundToPrecisionFn, getPrecision } from './numbers.js'
import { isValidUid } from './uid.js'

const getCustomFieldType = (valueType, hasOptionSet) => {
    if (hasOptionSet) {
        return TYPE_STRING
    }
    if (numberValueTypes.includes(valueType)) {
        return TYPE_NUMBER
    }
    if (dateValueTypes.includes(valueType)) {
        return TYPE_DATE
    }
    if (datetimeValueTypes.includes(valueType)) {
        return TYPE_DATETIME
    }
    if (timeValueTypes.includes(valueType)) {
        return TYPE_TIME
    }
    return TYPE_STRING
}

const DATE_LIKE_TYPES = new Set([TYPE_DATE, TYPE_DATETIME, TYPE_TIME])

// The analytics response's own "eventstatus" column holds status codes, named in the cells
const EVENT_STATUS = 'eventstatus'

const getCustomFieldRenderer = (dataKey, type, valueType) => {
    if (dataKey === EVENT_STATUS) {
        return RENDERER_EVENT_STATUS
    }
    if (DATE_LIKE_TYPES.has(type)) {
        return RENDERER_DATE
    }
    if (ouValueTypes.includes(valueType)) {
        return RENDERER_ORG_UNIT
    }
    if (booleanValueTypes.includes(valueType)) {
        return RENDERER_BOOLEAN
    }
    return undefined
}

const ID = 'id'
const VALUE = 'rawValue'
const LEGEND = 'legend'
const RANGE = 'range'
const LEVEL = ORG_UNIT_LEVEL_DATA_KEY
const TYPE = 'type'
const COLOR = 'color'
const GROUP = 'group'
const ICON = 'icon'
const OUBOUNDARY = 'ouBoundary'
const EVENTDATE = 'eventdate'
const LASTUPDATED = 'lastupdated'
const ORG_UNIT_PATH = ORG_UNIT_PATH_DATA_KEY
const ORG_UNIT = ORG_UNIT_DATA_KEY
const ORG_UNIT_ID = ORG_UNIT_ID_DATA_KEY

export const ERROR_NON_HOMOGENOUS_FEATURES = 'NON_HOMOGENOUS_FEATURES'

const defaultFieldsMap = () => ({
    [ID]: {
        name: i18n.t('ID'),
        dataKey: ID,
        type: TYPE_STRING,
        defaultHidden: true,
    },
    [ORG_UNIT_ID]: {
        name: i18n.t('Org unit ID'),
        dataKey: ORG_UNIT_ID,
        type: TYPE_STRING,
        defaultHidden: true,
    },
    [ORG_UNIT]: {
        name: i18n.t('Org unit'),
        dataKey: ORG_UNIT,
        type: TYPE_STRING,
        renderer: RENDERER_ORG_UNIT_NAME,
    },
    [LEVEL]: {
        name: i18n.t('Org unit level'),
        dataKey: LEVEL,
        type: TYPE_NUMBER,
        defaultHidden: true,
    },
    [TYPE]: {
        name: i18n.t('Geometry type'),
        dataKey: TYPE,
        type: TYPE_STRING,
        renderer: RENDERER_GEOMETRY,
        defaultHidden: true,
    },
    [VALUE]: { name: i18n.t('Value'), dataKey: VALUE, type: TYPE_NUMBER },
    [LEGEND]: { name: i18n.t('Legend'), dataKey: LEGEND, type: TYPE_STRING },
    [RANGE]: { name: i18n.t('Range'), dataKey: RANGE, type: TYPE_STRING },
    [OUBOUNDARY]: {
        name: i18n.t('Org unit boundary'),
        dataKey: OUBOUNDARY,
        type: TYPE_STRING,
    },
    [ORG_UNIT_PATH]: {
        name: i18n.t('Org unit hierarchy'),
        dataKey: ORG_UNIT_PATH,
        type: TYPE_ORG_UNIT,
        renderer: RENDERER_ORG_UNIT,
        defaultHidden: true,
    },
    [EVENTDATE]: {
        name: i18n.t('Event date'),
        dataKey: EVENTDATE,
        type: TYPE_DATE,
        renderer: RENDERER_DATE,
    },
    [LASTUPDATED]: {
        name: i18n.t('Last updated'),
        dataKey: LASTUPDATED,
        type: TYPE_DATETIME,
        renderer: RENDERER_DATE,
        defaultHidden: true,
    },
    [COLOR]: {
        name: i18n.t('Color'),
        dataKey: COLOR,
        type: TYPE_STRING,
        renderer: RENDERER_COLOR,
    },
    [GROUP]: { name: i18n.t('Group'), dataKey: GROUP, type: TYPE_STRING },
    [ICON]: {
        name: i18n.t('Icon'),
        dataKey: ICON,
        type: TYPE_STRING,
        renderer: RENDERER_ICON,
    },
})

const idFieldAs = (name) => ({ ...defaultFieldsMap()[ID], name })

const getOrgUnitCoreFields = (idLabel, { includeOrgUnitId = false } = {}) => [
    idFieldAs(idLabel),
    ...(includeOrgUnitId ? [defaultFieldsMap()[ORG_UNIT_ID]] : []),
    defaultFieldsMap()[ORG_UNIT],
    defaultFieldsMap()[LEVEL],
    defaultFieldsMap()[ORG_UNIT_PATH],
]

const getStyleHeaders = ({
    hasLegend,
    hasRange,
    hasGroup,
    hasColor,
    hasIcon,
    isColorHidden = false,
}) => {
    const headers = []
    // The Legend cell already shows the class's range, group, color or icon
    const hiddenBesideLegend = hasLegend ? { defaultHidden: true } : {}
    if (hasLegend) {
        headers.push(defaultFieldsMap()[LEGEND])
    }
    if (hasRange) {
        headers.push({ ...defaultFieldsMap()[RANGE], ...hiddenBesideLegend })
    }
    if (hasGroup) {
        headers.push({ ...defaultFieldsMap()[GROUP], ...hiddenBesideLegend })
    }
    if (hasColor) {
        headers.push({
            ...defaultFieldsMap()[COLOR],
            ...hiddenBesideLegend,
            ...(isColorHidden && { defaultHidden: true }),
        })
    }
    if (hasIcon) {
        headers.push({ ...defaultFieldsMap()[ICON], ...hiddenBesideLegend })
    }
    return headers
}

const getThematicHeaders = () =>
    getOrgUnitCoreFields(i18n.t('Org unit ID'))
        .concat(defaultFieldsMap()[VALUE])
        .concat(
            getStyleHeaders({ hasLegend: true, hasRange: true, hasColor: true })
        )
        .concat(defaultFieldsMap()[TYPE])

const getMultiPeriodThematicHeaders = ({ isTimelineThematic, periods }) => {
    const headers = isTimelineThematic
        ? getThematicHeaders().map((header) =>
              [VALUE, LEGEND, RANGE, COLOR].includes(header.dataKey)
                  ? {
                        ...header,
                        name: i18n.t('{{- column}} (current period)', {
                            column: header.name,
                        }),
                    }
                  : header
          )
        : getOrgUnitHeaders()

    for (const period of periods ?? []) {
        headers.push({
            name: i18n.t('Value ({{- period}})', { period: period.name }),
            dataKey: getPeriodDataKey(period.id),
            type: TYPE_NUMBER,
            // A split map has no current period: its values are its only data
            ...(isTimelineThematic && { defaultHidden: true }),
        })
    }

    return headers
}

const getEventHeaders = ({
    layerHeaders = [],
    styleDataItem,
    labelDataItem,
    countEventsOutsideOrgUnits,
}) => {
    // The data elements the map styles or labels events by show; the others start hidden
    const shownDataKeys = new Set(
        [EVENT_STATUS, styleDataItem?.id, labelDataItem?.id].filter(Boolean)
    )
    const fields = getOrgUnitCoreFields(i18n.t('Event ID'), {
        includeOrgUnitId: true,
    })
        .concat(defaultFieldsMap()[EVENTDATE])
        .concat(defaultFieldsMap()[LASTUPDATED])

    if (countEventsOutsideOrgUnits) {
        fields.push(defaultFieldsMap()[OUBOUNDARY])
    }

    // A handful of the analytics response's own fixed column names
    // (e.g. "lastupdated", "eventstatus") happen to be 11 letters
    const fixedDataKeys = new Set(fields.map((f) => f.dataKey))

    const customFields = layerHeaders
        .filter(({ name }) => isValidUid(name) && !fixedDataKeys.has(name))
        .map(({ name: dataKey, column: name, valueType, optionSet }) => {
            const type = getCustomFieldType(valueType, !!optionSet)
            return {
                name,
                dataKey,
                type,
                renderer: getCustomFieldRenderer(dataKey, type, valueType),
                optionSet: optionSet || null,
                ...(!shownDataKeys.has(dataKey) && { defaultHidden: true }),
            }
        })

    customFields.push(
        ...getStyleHeaders({
            hasLegend: true,
            hasRange: true,
            hasColor: true,
        })
    )

    return fields.concat(customFields).concat(defaultFieldsMap()[TYPE])
}

// Facility layers draw icons: the Icon column also shows the unclassified facilities' dot,
// and the Color column, which only holds that dot's color, starts hidden
const getOrgUnitStyleHeaders = (data, { drawsIcons = false } = {}) => {
    let hasLegend = false
    let hasGroup = false
    let hasColor = false
    let hasIcon = false

    for (const d of data ?? []) {
        hasLegend ||= d.legend != null
        hasGroup ||= d.group != null
        hasColor ||= d.color != null
        hasIcon ||= d.icon != null

        if (hasLegend && hasGroup && hasColor && hasIcon) {
            break
        }
    }

    return getStyleHeaders({
        hasLegend,
        hasGroup,
        hasColor,
        hasIcon,
        isColorHidden: drawsIcons,
    })
}

const getFixedFieldsWithOrgUnitStyle = (data, options) =>
    getOrgUnitCoreFields(i18n.t('Org unit ID'))
        .concat(getOrgUnitStyleHeaders(data, options))
        .concat(defaultFieldsMap()[TYPE])

const getOrgUnitHeaders = (data) => getFixedFieldsWithOrgUnitStyle(data)

const getFacilityHeaders = (data) =>
    getFixedFieldsWithOrgUnitStyle(data, { drawsIcons: true })

const toTitleCase = (str) =>
    str.replace(
        /\w\S*/g,
        (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    )

// Cells and filters round a column to the precision of its values
const getFieldRounding = (data, dataKey) => {
    if (!data?.length) {
        return { roundFn: null, decimals: undefined }
    }
    const decimals = getPrecision(data.map((d) => d[dataKey]))
    return { roundFn: getRoundToPrecisionFn(decimals), decimals }
}

// One column per selected band (e.g. population by age and sex), as the
// Earth Engine worker names their aggregations
const getBandFields = ({ bands, band, aggregationType, data }) => {
    if (!bands?.multiple || !Array.isArray(band) || band.length < 2) {
        return []
    }
    const selectedBands = bands.list?.filter((b) => band.includes(b.id)) ?? []
    const isSingleType = aggregationType.length === 1
    return selectedBands.flatMap(({ id: bandId, name: bandName }) =>
        aggregationType.map((type) => {
            const dataKey = isSingleType ? bandId : `${bandId}_${type}`
            return {
                name: isSingleType
                    ? bandName
                    : toTitleCase(`${type} ${bandName}`),
                dataKey,
                ...getFieldRounding(data, dataKey),
                type: TYPE_NUMBER,
                defaultHidden: true,
            }
        })
    )
}

const getEarthEngineHeaders = ({
    aggregationType,
    legend,
    data,
    bands,
    band,
}) => {
    const { title, items } = legend

    let customFields = []

    if (hasClasses(aggregationType) && items) {
        customFields = items.map(({ value, name }) => ({
            name,
            dataKey: String(value),
            roundFn: getRoundToPrecisionFn(2),
            decimals: 2,
            type: TYPE_NUMBER,
        }))
    } else if (Array.isArray(aggregationType) && aggregationType.length) {
        customFields = aggregationType
            .map((type) => ({
                name: toTitleCase(`${type} ${title}`),
                dataKey: type,
                ...getFieldRounding(data, type),
                type: TYPE_NUMBER,
            }))
            .concat(getBandFields({ bands, band, aggregationType, data }))
    }

    return getOrgUnitCoreFields(i18n.t('Org unit ID'))
        .concat(customFields)
        .concat(defaultFieldsMap()[TYPE])
}

const getGeoJsonUrlHeaders = (firstDataItem) =>
    getGeojsonDisplayData(firstDataItem).map((header) =>
        header.dataKey === COLOR ? defaultFieldsMap()[COLOR] : header
    )

export const getHeadersForLayer = (layerType, ctx) => {
    switch (layerType) {
        case THEMATIC_LAYER:
            return {
                headers: ctx.isMultiPeriodThematic
                    ? getMultiPeriodThematicHeaders({
                          isTimelineThematic: ctx.isTimelineThematic,
                          periods: ctx.periods,
                      })
                    : getThematicHeaders(),
            }
        case EVENT_LAYER:
            return {
                headers: getEventHeaders({
                    layerHeaders: ctx.layerHeaders,
                    styleDataItem: ctx.styleDataItem,
                    labelDataItem: ctx.labelDataItem,
                    countEventsOutsideOrgUnits: ctx.countEventsOutsideOrgUnits,
                }),
            }
        case ORG_UNIT_LAYER:
            return { headers: getOrgUnitHeaders(ctx.data) }
        case EARTH_ENGINE_LAYER:
            return {
                headers: getEarthEngineHeaders({
                    aggregationType: ctx.aggregationType,
                    legend: ctx.legend,
                    data: ctx.data,
                    bands: ctx.bands,
                    band: ctx.band,
                }),
            }
        case FACILITY_LAYER:
            return { headers: getFacilityHeaders(ctx.data) }
        case GEOJSON_URL_LAYER: {
            // Unlike the other cases, this reads the raw layer data
            // rather than dataWithAggregations
            const rawData = ctx.rawData ?? []
            const nonMultiType = (type) => type.replaceAll('Multi', '')
            const isHomogenous = rawData.every(
                (feature) =>
                    nonMultiType(feature.geometry.type) ===
                    nonMultiType(rawData[0]?.geometry.type ?? '')
            )
            if (!isHomogenous) {
                return { errorCode: ERROR_NON_HOMOGENOUS_FEATURES }
            }
            return { headers: getGeoJsonUrlHeaders(rawData[0]) }
        }
        default:
            return { headers: null }
    }
}

// A thematic layer that displays several periods, as a timeline or a split map
export const getThematicPeriodDisplay = ({ layer, renderingStrategy }) => {
    const isMultiPeriodThematic =
        layer === THEMATIC_LAYER &&
        !!renderingStrategy &&
        renderingStrategy !== RENDERING_STRATEGY_SINGLE
    return {
        isMultiPeriodThematic,
        isTimelineThematic:
            isMultiPeriodThematic &&
            renderingStrategy === RENDERING_STRATEGY_TIMELINE,
    }
}

// The table columns of a layer, from its settings and its table rows
export const getLayerHeaders = (layer, { data, rawData }) =>
    getHeadersForLayer(layer.layer, {
        ...getThematicPeriodDisplay(layer),
        periods: layer.periods,
        layerHeaders: layer.headers,
        styleDataItem: layer.styleDataItem,
        labelDataItem: layer.labelDataItem,
        countEventsOutsideOrgUnits: layer.countEventsOutsideOrgUnits,
        aggregationType: layer.aggregationType,
        legend: layer.legend,
        band: layer.band,
        bands: layer.bands,
        data,
        rawData,
    })

// Filters on columns a loaded layer no longer has would hide all its features;
// without features or after an error, nothing tells which columns remain
export const getFilterKeysWithoutColumn = (layer) => {
    const filterKeys = Object.keys(layer.dataFilters ?? {})
    const features = [...(layer.data ?? []), ...(layer.dataWithoutCoords ?? [])]
    if (
        !filterKeys.length ||
        !layer.isLoaded ||
        layer.loadError ||
        !features.length
    ) {
        return []
    }

    const { headers } = getLayerHeaders(layer, {
        data: features.map((feature) => feature.properties ?? feature),
        rawData: layer.data,
    })
    const columnKeys = new Set(headers?.map(({ dataKey }) => dataKey))
    return headers ? filterKeys.filter((key) => !columnKeys.has(key)) : []
}

const CLASS_KEYS = new Set([LEGEND, RANGE, GROUP, COLOR, ICON])

// The classes the layer card shows, which the Legend, Range, Group, Color and Icon columns pick from
export const getLegendClasses = (legend) => {
    if (!legend) {
        return undefined
    }
    const items = (legend.items ?? []).map(
        ({ name, startValue, endValue, color, image }) => [
            name,
            startValue,
            endValue,
            color,
            image,
        ]
    )
    // Single color bubbles have no classes: their Legend reads the values they span
    const { bubbles } = legend
    const span = bubbles?.color ? [bubbles.minValue, bubbles.maxValue] : []
    return JSON.stringify([items, span])
}

// A class picked in the previous legend may name another class, or none, in the new one
export const getFilterKeysOfChangedClasses = (previousClasses, layer) => {
    const classes = getLegendClasses(layer.legend)
    if (!previousClasses || !classes || classes === previousClasses) {
        return []
    }
    return Object.keys(layer.dataFilters ?? {}).filter((key) =>
        CLASS_KEYS.has(key)
    )
}
