import i18n from '@dhis2/d2-i18n'
import {
    FILTER_DATE,
    FILTER_NUMBER,
    FILTER_TEXT,
    OPERATOR_AFTER,
    OPERATOR_BEFORE,
    OPERATOR_CONTAINS,
    OPERATOR_EMPTY,
    OPERATOR_ENDS_WITH,
    OPERATOR_EQUAL,
    OPERATOR_GREATER,
    OPERATOR_GREATER_OR_EQUAL,
    OPERATOR_IN,
    OPERATOR_IS,
    OPERATOR_IS_NOT,
    OPERATOR_LESS,
    OPERATOR_LESS_OR_EQUAL,
    OPERATOR_NOT_CONTAINS,
    OPERATOR_NOT_EMPTY,
    OPERATOR_NOT_EQUAL,
    OPERATOR_NOT_IN,
    OPERATOR_NOT_ON,
    OPERATOR_ON,
    OPERATOR_ON_OR_AFTER,
    OPERATOR_ON_OR_BEFORE,
    OPERATOR_STARTS_WITH,
    SENTINEL_NO_VALUE,
} from '../../../constants/dataTable.js'
import {
    isEmptyOperator,
    isListOperator,
    needsSecondValue,
} from '../../../util/filter.js'
import { formatDate } from '../../../util/helpers.js'

const TEXT_SUMMARIES = {
    [OPERATOR_CONTAINS]: (value) => i18n.t('contains "{{- value}}"', { value }),
    [OPERATOR_NOT_CONTAINS]: (value) =>
        i18n.t('does not contain "{{- value}}"', { value }),
    [OPERATOR_IS]: (value) => i18n.t('is exactly "{{- value}}"', { value }),
    [OPERATOR_IS_NOT]: (value) => i18n.t('is not "{{- value}}"', { value }),
    [OPERATOR_STARTS_WITH]: (value) =>
        i18n.t('starts with "{{- value}}"', { value }),
    [OPERATOR_ENDS_WITH]: (value) =>
        i18n.t('ends with "{{- value}}"', { value }),
}

const NUMBER_SYMBOLS = {
    [OPERATOR_EQUAL]: '=',
    [OPERATOR_NOT_EQUAL]: '≠',
    [OPERATOR_GREATER]: '>',
    [OPERATOR_GREATER_OR_EQUAL]: '≥',
    [OPERATOR_LESS]: '<',
    [OPERATOR_LESS_OR_EQUAL]: '≤',
}

const ORDERED_SUMMARIES = {
    [OPERATOR_ON]: (value) => i18n.t('is exactly {{- value}}', { value }),
    [OPERATOR_NOT_ON]: (value) => i18n.t('is not {{- value}}', { value }),
    [OPERATOR_AFTER]: (value) => i18n.t('after {{- value}}', { value }),
    [OPERATOR_ON_OR_AFTER]: (value) =>
        i18n.t('after or including {{- value}}', { value }),
    [OPERATOR_BEFORE]: (value) => i18n.t('before {{- value}}', { value }),
    [OPERATOR_ON_OR_BEFORE]: (value) =>
        i18n.t('before or including {{- value}}', { value }),
}

const LIST_SUMMARIES = {
    [OPERATOR_IN]: (values) => i18n.t('is one of {{- values}}', { values }),
    [OPERATOR_NOT_IN]: (values) =>
        i18n.t('is not one of {{- values}}', { values }),
}

const EMPTY_SUMMARIES = {
    [OPERATOR_EMPTY]: () => i18n.t('is empty'),
    [OPERATOR_NOT_EMPTY]: () => i18n.t('is not empty'),
}

const formatBound = (value, type) =>
    type === FILTER_DATE ? formatDate(value) : value

const getConditionSummary = (filter) => {
    const { type, operator, value, value2 } = filter
    if (type === FILTER_TEXT) {
        return TEXT_SUMMARIES[operator](value)
    }
    if (needsSecondValue(filter)) {
        return `${formatBound(value, type)} – ${formatBound(value2, type)}`
    }
    if (type === FILTER_NUMBER) {
        return `${NUMBER_SYMBOLS[operator]} ${value}`
    }
    return ORDERED_SUMMARIES[operator](formatBound(value, type))
}

const formatValues = (keys, formatKey) => {
    const labels = keys.map((key) =>
        key === SENTINEL_NO_VALUE ? i18n.t('No value') : formatKey(key)
    )
    if (labels.length <= 2) {
        return labels.join(', ')
    }
    return i18n.t('{{- first}}, {{- second}} +{{count}}', {
        first: labels[0],
        second: labels[1],
        count: labels.length - 2,
    })
}

// Short text for the active filter chips, built from the filter alone
export const getFilterSummary = (filter, formatKey) => {
    const { operator } = filter
    if (isEmptyOperator(operator)) {
        return EMPTY_SUMMARIES[operator]()
    }
    if (isListOperator(operator)) {
        return LIST_SUMMARIES[operator](formatValues(filter.values, formatKey))
    }
    return getConditionSummary(filter)
}
