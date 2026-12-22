export const SENTINEL_NO_VALUE = '' // Matches filterData's existing null/undefined -> empty-string coercion (src/util/filter.js)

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

// Kinds of column filter condition, by the column's values
export const FILTER_TEXT = 'text'
export const FILTER_NUMBER = 'number'
export const FILTER_DATE = 'date'
export const FILTER_TIME = 'time'

export const OPERATOR_CONTAINS = 'contains'
export const OPERATOR_NOT_CONTAINS = 'notContains'
export const OPERATOR_IS = 'is'
export const OPERATOR_IS_NOT = 'isNot'
export const OPERATOR_STARTS_WITH = 'startsWith'
export const OPERATOR_ENDS_WITH = 'endsWith'
export const OPERATOR_EQUAL = 'eq'
export const OPERATOR_NOT_EQUAL = 'neq'
export const OPERATOR_GREATER = 'gt'
export const OPERATOR_GREATER_OR_EQUAL = 'gte'
export const OPERATOR_LESS = 'lt'
export const OPERATOR_LESS_OR_EQUAL = 'lte'
export const OPERATOR_BETWEEN = 'between'
export const OPERATOR_BETWEEN_ACROSS_MIDNIGHT = 'betweenAcrossMidnight'
export const OPERATOR_ON = 'on'
export const OPERATOR_NOT_ON = 'notOn'
export const OPERATOR_BEFORE = 'before'
export const OPERATOR_ON_OR_BEFORE = 'onOrBefore'
export const OPERATOR_AFTER = 'after'
export const OPERATOR_ON_OR_AFTER = 'onOrAfter'
// Offered on every column: the values picked in a list, and the rows without a value
export const OPERATOR_IN = 'in'
export const OPERATOR_NOT_IN = 'notIn'
export const OPERATOR_EMPTY = 'empty'
export const OPERATOR_NOT_EMPTY = 'notEmpty'

// Fired on the map by "Zoom to feature", so an open popup on that feature can follow it
export const MAP_EVENT_FEATURE_FIT = 'dhis2.featurefit'
