export const SENTINEL_NO_VALUE = '' // Matches filterData's existing null/undefined -> empty-string coercion (src/util/filter.js)
export const SENTINEL_ANY_VALUE = '__any_value__'

export const SORT_ASCENDING = 'asc'
export const SORT_DESCENDING = 'desc'

export const RENDERER_COLOR = 'rendercolor'
export const RENDERER_ICON = 'rendericon'
export const RENDERER_DATE = 'renderdate'
export const RENDERER_ORG_UNIT = 'renderorgunit'
export const RENDERER_ORG_UNIT_NAME = 'renderorgunitname'
export const RENDERER_BOOLEAN = 'renderboolean'
export const RENDERER_GEOMETRY = 'rendergeometry'
export const RENDERER_EVENT_STATUS = 'rendereventstatus'

// The Icon column's value for unclassified facilities, drawn as a dot
export const ICON_UNCLASSIFIED = 'unclassified'

export const TYPE_NUMBER = 'number'
export const TYPE_STRING = 'string'
export const TYPE_DATE = 'date'
export const TYPE_DATETIME = 'datetime'
export const TYPE_TIME = 'time'
export const TYPE_ORG_UNIT = 'orgUnit'

export const ORG_UNIT_PATH_DATA_KEY = 'orgUnitPath'
export const ORG_UNIT_DATA_KEY = 'orgUnitOwn'
export const ORG_UNIT_ID_DATA_KEY = 'orgUnitId'
export const ORG_UNIT_LEVEL_DATA_KEY = 'level'

// A period's value column, in table rows and on map features
export const getPeriodDataKey = (periodId) => `period_${periodId}_rawValue`
