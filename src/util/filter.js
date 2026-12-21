import {
    SENTINEL_ANY_VALUE,
    SENTINEL_NO_VALUE,
    FILTER_TEXT,
    FILTER_NUMBER,
    OPERATOR_CONTAINS,
    OPERATOR_NOT_CONTAINS,
    OPERATOR_IS,
    OPERATOR_IS_NOT,
    OPERATOR_STARTS_WITH,
    OPERATOR_ENDS_WITH,
    OPERATOR_EQUAL,
    OPERATOR_NOT_EQUAL,
    OPERATOR_GREATER,
    OPERATOR_GREATER_OR_EQUAL,
    OPERATOR_LESS,
    OPERATOR_LESS_OR_EQUAL,
    OPERATOR_BETWEEN,
    OPERATOR_IN,
    OPERATOR_NOT_IN,
    OPERATOR_EMPTY,
    OPERATOR_NOT_EMPTY,
} from '../constants/dataTable.js'

// A column filter is { type, operator, value, value2, values, excludedByCondition }: one
// operator, with the value(s) a condition compares to, or the values picked in a list.
// Columns whose cells show a name instead of the value (org units, options)
// store their condition as excludedByCondition, the values it leaves out,
// so the map can apply it without the names.

// "No value": missing, empty or blank text, or a number that isn't one
export const isEmptyValue = (value) => {
    if (value == null) {
        return true
    }
    if (typeof value === 'number') {
        return Number.isNaN(value)
    }
    return String(value).trim() === ''
}

// A value's key in a filter's list of values, the same for every missing value
export const toFilterKey = (value) =>
    isEmptyValue(value) ? SENTINEL_NO_VALUE : String(value)

// Text compared without case or accents
export const normalizeText = (text) =>
    String(text)
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim()

const textOperators = {
    [OPERATOR_CONTAINS]: (text, query) => text.includes(query),
    [OPERATOR_NOT_CONTAINS]: (text, query) => !text.includes(query),
    [OPERATOR_IS]: (text, query) => text === query,
    [OPERATOR_IS_NOT]: (text, query) => text !== query,
    [OPERATOR_STARTS_WITH]: (text, query) => text.startsWith(query),
    [OPERATOR_ENDS_WITH]: (text, query) => text.endsWith(query),
}

const numberOperators = {
    [OPERATOR_EQUAL]: (number, a) => number === a,
    [OPERATOR_NOT_EQUAL]: (number, a) => number !== a,
    [OPERATOR_GREATER]: (number, a) => number > a,
    [OPERATOR_GREATER_OR_EQUAL]: (number, a) => number >= a,
    [OPERATOR_LESS]: (number, a) => number < a,
    [OPERATOR_LESS_OR_EQUAL]: (number, a) => number <= a,
    [OPERATOR_BETWEEN]: (number, a, b) => number >= a && number <= b,
}

const operatorsByType = {
    [FILTER_TEXT]: textOperators,
    [FILTER_NUMBER]: numberOperators,
}

const LIST_OPERATORS = new Set([OPERATOR_IN, OPERATOR_NOT_IN])
const EMPTY_OPERATORS = new Set([OPERATOR_EMPTY, OPERATOR_NOT_EMPTY])

// A row without a value doesn't contain the text either, so these keep it
const NEGATIVE_OPERATORS = new Set([
    OPERATOR_NOT_CONTAINS,
    OPERATOR_IS_NOT,
    OPERATOR_NOT_EQUAL,
])

export const isListOperator = (operator) => LIST_OPERATORS.has(operator)

export const isEmptyOperator = (operator) => EMPTY_OPERATORS.has(operator)

const isBlank = (text) => text == null || String(text).trim() === ''

const needsSecondValue = (filter) => filter.operator === OPERATOR_BETWEEN

// Whether the filter compares values to the ones typed, complete (Between needs both values)
export const hasCondition = (filter) =>
    !!operatorsByType[filter?.type]?.[filter.operator] &&
    !isBlank(filter.value) &&
    (!needsSecondValue(filter) || !isBlank(filter.value2))

// Whether the filter can be applied: a complete condition, a value picked, or an empty operator
export const isCompleteFilter = (filter) => {
    if (isEmptyOperator(filter?.operator)) {
        return true
    }
    if (isListOperator(filter?.operator)) {
        return filter.values?.length > 0
    }
    return hasCondition(filter)
}

// The condition as a test on one value, prepared once per filter; null without one
export const getConditionTest = (filter) => {
    if (!hasCondition(filter)) {
        return null
    }
    const { type, operator, value, value2 } = filter
    const test = operatorsByType[type][operator]

    if (type === FILTER_NUMBER) {
        const a = Number(value)
        const b = Number(value2)
        return (cell) => test(Number(cell), a, b)
    }
    const query = normalizeText(value)
    return (cell) => test(normalizeText(cell), query)
}

// A condition matched on names, applied through the values it leaves out
const getExcludedTest = (excludedByCondition) => {
    const excluded = new Set(excludedByCondition)
    return (value) => !excluded.has(toFilterKey(value))
}

// The list operators find rows without a value through their "No value" key
const prepareListFilter = ({ operator, values }) => {
    const keys = new Set(values)
    const isIn = operator === OPERATOR_IN
    return (value) => keys.has(toFilterKey(value)) === isIn
}

const prepareColumnFilter = (filter) => {
    const { operator } = filter
    if (operator === OPERATOR_EMPTY) {
        return isEmptyValue
    }
    if (operator === OPERATOR_NOT_EMPTY) {
        return (value) => !isEmptyValue(value)
    }
    if (isListOperator(operator)) {
        return prepareListFilter(filter)
    }
    const condition = filter.excludedByCondition
        ? getExcludedTest(filter.excludedByCondition)
        : getConditionTest(filter)
    if (!condition) {
        return () => true
    }
    const keepsNoValue = NEGATIVE_OPERATORS.has(operator)
    return (value) => (isEmptyValue(value) ? keepsNoValue : condition(value))
}

export const isOrgUnitValueFilter = (filter) =>
    filter != null &&
    typeof filter === 'object' &&
    !Array.isArray(filter) &&
    Array.isArray(filter.values) &&
    filter.searchDerived === true

// Simple check if string contains another string
export const stringFilter = (string, filter) => {
    return ('' + string).toLowerCase().includes(filter.toLowerCase())
}

// Returns true if the filter is true
const isTrueFilter = (value, filter) => {
    if (filter.includes('>=')) {
        return value >= Number(filter.split('>=')[1])
    }

    if (filter.includes('<=')) {
        return value <= Number(filter.split('<=')[1])
    }

    if (filter.includes('>')) {
        return value > Number(filter.split('>')[1])
    }

    if (filter.includes('<')) {
        return value < Number(filter.split('<')[1])
    }

    return value === Number(filter) // Equal number
}

// Numeric filter supporting AND, OR, GREATER THAN, LESS THAN or equal number
export const numericFilter = (value, filter) => {
    // TODO: Syntax error handling
    return filter.split(',').some((orFilter) => {
        // OR filter
        return orFilter
            .split('&')
            .every((filter) => isTrueFilter(value, filter)) // AND filter
    })
}

// The search fields under the column names, until every column has a filter button
const prepareSearchFieldFilter = (filter) => (value) => {
    const stringValue = value == null ? SENTINEL_NO_VALUE : String(value)

    if (isOrgUnitValueFilter(filter)) {
        return filter.values.includes(stringValue)
    }

    if (Array.isArray(filter)) {
        // Multi-select: OR match against the raw stored value
        return (
            filter.length === 0 ||
            filter.includes(stringValue) ||
            (stringValue !== SENTINEL_NO_VALUE &&
                filter.includes(SENTINEL_ANY_VALUE))
        )
    }

    return typeof value === 'number'
        ? numericFilter(value, filter)
        : stringFilter(value, filter)
}

const prepareFilter = (filter) =>
    filter?.type
        ? prepareColumnFilter(filter)
        : prepareSearchFieldFilter(filter)

// The rows (or GeoJSON features) that pass every filter, each filter prepared once
export const filterData = (data, filters) => {
    if (!filters) {
        return data
    }

    const tests = Object.entries(filters)
        .filter(([, filter]) => filter != null)
        .map(([field, filter]) => [field, prepareFilter(filter)])

    return data.filter((d) => {
        const props = d.properties || d // GeoJSON or plain object
        return tests.every(([field, test]) => test(props[field]))
    })
}

// Setting a condition unchecks "No value", clearing it checks it back
export const updateNoValueForCondition = (previous, next) => {
    if (hasCondition(previous) === hasCondition(next)) {
        return next
    }
    const excluded = new Set(next.excluded)
    if (hasCondition(next)) {
        excluded.add(SENTINEL_NO_VALUE)
    } else {
        excluded.delete(SENTINEL_NO_VALUE)
    }
    return { ...next, excluded: [...excluded] }
}

// A filter that can't be applied, so it keeps every row
export const isEmptyFilter = (filter) => !filter || !isCompleteFilter(filter)

const sortedKeys = (keys) =>
    [...(keys ?? [])].sort((a, b) => a.localeCompare(b))

// The filter as stored: only what its operator uses, values sorted
export const normalizeFilter = (filter) => {
    if (isEmptyFilter(filter)) {
        return null
    }
    const { type, operator } = filter
    if (isEmptyOperator(operator)) {
        return { type, operator }
    }
    if (isListOperator(operator)) {
        return { type, operator, values: sortedKeys(filter.values) }
    }
    const normalized = { type, operator, value: String(filter.value).trim() }
    if (needsSecondValue(filter)) {
        normalized.value2 = String(filter.value2).trim()
    }
    if (filter.excludedByCondition) {
        normalized.excludedByCondition = sortedKeys(filter.excludedByCondition)
    }
    return normalized
}

// Tells whether applying a draft would change the column's filter
export const isSameFilter = (a, b) =>
    JSON.stringify(normalizeFilter(a)) === JSON.stringify(normalizeFilter(b))
