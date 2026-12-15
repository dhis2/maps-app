import i18n from '@dhis2/d2-i18n'
import {
    SENTINEL_NO_VALUE,
    FILTER_TEXT,
    FILTER_NUMBER,
    FILTER_DATE,
    FILTER_TIME,
    OPERATOR_CONTAINS,
    OPERATOR_NOT_CONTAINS,
    OPERATOR_IS,
    OPERATOR_STARTS_WITH,
    OPERATOR_EQUAL,
    OPERATOR_NOT_EQUAL,
    OPERATOR_GREATER,
    OPERATOR_GREATER_OR_EQUAL,
    OPERATOR_LESS,
    OPERATOR_LESS_OR_EQUAL,
    OPERATOR_BETWEEN,
    OPERATOR_BETWEEN_ACROSS_MIDNIGHT,
    OPERATOR_ON,
    OPERATOR_BEFORE,
    OPERATOR_AFTER,
} from '../constants/dataTable.js'
import {
    DEFAULT_PLACEHOLDER,
    TIME_PLACEHOLDER,
    formatDateOnBlur,
    formatTimeOnBlur,
} from './date.js'
import { getRoundToPrecisionFn } from './numbers.js'

// A column filter is { type, operator, value, value2, excluded, excludedByCondition }:
// a condition on the column's values, and the values unchecked in its list.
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

// Columns whose cells round their numbers (Earth Engine) are filtered on the rounded number
export const getShownValueFn = (decimals) => {
    if (decimals === undefined) {
        return (value) => value
    }
    const round = getRoundToPrecisionFn(decimals)
    return (value) => (isEmptyValue(value) ? value : round(Number(value)))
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
    [OPERATOR_STARTS_WITH]: (text, query) => text.startsWith(query),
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

// Dates and times compare as text: YYYY-MM-DD (by day) and HH:MM
const orderedOperators = {
    [OPERATOR_ON]: (text, a) => text === a,
    [OPERATOR_BEFORE]: (text, a) => text < a,
    [OPERATOR_AFTER]: (text, a) => text > a,
    [OPERATOR_BETWEEN]: (text, a, b) => text >= a && text <= b,
}

const timeOperators = {
    ...orderedOperators,
    [OPERATOR_BETWEEN_ACROSS_MIDNIGHT]: (text, a, b) => text >= a || text <= b,
}

const operatorsByType = {
    [FILTER_TEXT]: textOperators,
    [FILTER_NUMBER]: numberOperators,
    [FILTER_DATE]: orderedOperators,
    [FILTER_TIME]: timeOperators,
}

const COMPARED_LENGTH = { [FILTER_DATE]: 10, [FILTER_TIME]: 5 }

const isBlank = (text) => text == null || String(text).trim() === ''

const TWO_VALUE_OPERATORS = new Set([
    OPERATOR_BETWEEN,
    OPERATOR_BETWEEN_ACROSS_MIDNIGHT,
])

export const needsSecondValue = (filter) =>
    TWO_VALUE_OPERATORS.has(filter.operator)

// Whether the filter has a complete condition (Between needs both values)
export const hasCondition = (filter) =>
    !!operatorsByType[filter?.type]?.[filter.operator] &&
    !isBlank(filter.value) &&
    (!needsSecondValue(filter) || !isBlank(filter.value2))

const toComparedText = (value, type) =>
    String(value).trim().slice(0, COMPARED_LENGTH[type])

// Typed dates and times count as completed, as when the user leaves the field: 9 is 09:00
const COMPLETE_TYPED = {
    [FILTER_DATE]: formatDateOnBlur,
    [FILTER_TIME]: formatTimeOnBlur,
}

const toTypedValue = (value, type) => {
    const text = String(value).trim()
    return COMPLETE_TYPED[type]?.(text) ?? text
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
    if (type === FILTER_TEXT) {
        const query = normalizeText(value)
        return (cell) => test(normalizeText(cell), query)
    }
    const a = toComparedText(toTypedValue(value, type), type)
    const b = toComparedText(toTypedValue(value2 ?? '', type), type)
    return (cell) => test(toComparedText(cell, type), a, b)
}

// Rows without a value follow the "No value" checkbox, whatever the condition
const prepareColumnFilter = (filter) => {
    const excluded = new Set([
        ...(filter.excluded ?? []),
        ...(filter.excludedByCondition ?? []),
    ])
    const condition = filter.excludedByCondition
        ? null
        : getConditionTest(filter)
    const toShownValue = getShownValueFn(filter.decimals)

    return (rawValue) => {
        const value = toShownValue(rawValue)
        const key = toFilterKey(value)
        if (excluded.has(key)) {
            return false
        }
        return key === SENTINEL_NO_VALUE || !condition || condition(value)
    }
}

// The rows (or GeoJSON features) that pass every filter, each filter prepared once
export const filterData = (data, filters) => {
    if (!filters) {
        return data
    }

    const tests = Object.entries(filters)
        .filter(([, filter]) => filter != null)
        .map(([field, filter]) => [field, prepareColumnFilter(filter)])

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

// A filter that would keep every row
export const isEmptyFilter = (filter) =>
    !filter ||
    (!hasCondition(filter) &&
        !filter.excluded?.length &&
        !filter.excludedByCondition?.length)

const BOUNDS_ERRORS = {
    [FILTER_NUMBER]: () =>
        i18n.t('The second number must be greater than the first'),
    [FILTER_DATE]: () => i18n.t('The end date must be after the start date'),
    [FILTER_TIME]: () => i18n.t('The end time must be after the start time'),
}

const isNotNumber = (text) => !isBlank(text) && Number.isNaN(Number(text))

// Across midnight, the end time comes before the start time
const getBoundsError = (filter) =>
    filter.operator === OPERATOR_BETWEEN_ACROSS_MIDNIGHT
        ? i18n.t('The end time must be before the start time')
        : BOUNDS_ERRORS[filter.type]?.()

const areBoundsReversed = ({ type, operator, value, value2 }) => {
    if (type === FILTER_NUMBER) {
        return Number(value) > Number(value2)
    }
    const start = toComparedText(toTypedValue(value, type), type)
    const end = toComparedText(toTypedValue(value2, type), type)
    return operator === OPERATOR_BETWEEN_ACROSS_MIDNIGHT
        ? start <= end
        : start > end
}

const COMPLETE_VALUE_PATTERNS = {
    [FILTER_DATE]: /^\d{4}-\d{2}-\d{2}$/,
    [FILTER_TIME]: /^\d{2}:\d{2}$/,
}

const UNFINISHED_HINTS = {
    [FILTER_DATE]: () =>
        i18n.t('Enter a full date, {{format}}', {
            format: DEFAULT_PLACEHOLDER,
        }),
    [FILTER_TIME]: () =>
        i18n.t('Enter a full time, {{format}}', { format: TIME_PLACEHOLDER }),
}

const isUnfinished = (value, type) =>
    !isBlank(value) &&
    !COMPLETE_VALUE_PATTERNS[type].test(toTypedValue(value, type))

// A date or time typed only in part, such as 2025-03
const hasUnfinishedValue = (filter) =>
    !!COMPLETE_VALUE_PATTERNS[filter.type] &&
    (isUnfinished(filter.value, filter.type) ||
        (needsSecondValue(filter) && isUnfinished(filter.value2, filter.type)))

const TYPES_WITH_MESSAGES = new Set([FILTER_NUMBER, FILTER_DATE, FILTER_TIME])

// The filter types getFilterMessage can say something about
export const hasFilterMessages = (type) => TYPES_WITH_MESSAGES.has(type)

// Shown under the inputs: a missing or unfinished value is a hint, the rest are errors
export const getFilterMessage = (filter) => {
    if (!filter?.operator) {
        return null
    }
    if (
        filter.type === FILTER_NUMBER &&
        (isNotNumber(filter.value) || isNotNumber(filter.value2))
    ) {
        return { text: i18n.t('Enter a number'), isError: true }
    }
    if (hasUnfinishedValue(filter)) {
        return { text: UNFINISHED_HINTS[filter.type](), isError: false }
    }
    if (!needsSecondValue(filter)) {
        return null
    }
    if (isBlank(filter.value) !== isBlank(filter.value2)) {
        return { text: i18n.t('Fill in both values'), isError: false }
    }
    if (!isBlank(filter.value) && areBoundsReversed(filter)) {
        const text = getBoundsError(filter)
        return text ? { text, isError: true } : null
    }
    return null
}

// A filter with a message can't be applied
export const getFilterError = (filter) => getFilterMessage(filter)?.text ?? null

const sortedKeys = (keys) =>
    [...(keys ?? [])].sort((a, b) => a.localeCompare(b))

// The filter as stored: no empty condition, values sorted
export const normalizeFilter = (filter) => {
    if (isEmptyFilter(filter)) {
        return null
    }
    const normalized = {
        type: filter.type,
        excluded: sortedKeys(filter.excluded),
    }
    if (hasCondition(filter)) {
        normalized.operator = filter.operator
        normalized.value = toTypedValue(filter.value, filter.type)
        if (needsSecondValue(filter)) {
            normalized.value2 = toTypedValue(filter.value2, filter.type)
        }
    }
    if (filter.excludedByCondition) {
        normalized.excludedByCondition = sortedKeys(filter.excludedByCondition)
    }
    if (filter.decimals !== undefined) {
        normalized.decimals = filter.decimals
    }
    return normalized
}

// Tells whether applying a draft would change the column's filter
export const isSameFilter = (a, b) =>
    JSON.stringify(normalizeFilter(a)) === JSON.stringify(normalizeFilter(b))
