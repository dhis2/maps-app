import i18n from '@dhis2/d2-i18n'
import {
    FILTER_DATE,
    FILTER_NUMBER,
    FILTER_TEXT,
    FILTER_TIME,
    OPERATOR_AFTER,
    OPERATOR_BEFORE,
    OPERATOR_BETWEEN,
    OPERATOR_BETWEEN_ACROSS_MIDNIGHT,
    OPERATOR_ON,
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
    OPERATOR_ON_OR_AFTER,
    OPERATOR_ON_OR_BEFORE,
    OPERATOR_STARTS_WITH,
} from '../../../constants/dataTable.js'

const getTextOperators = () => [
    { value: OPERATOR_CONTAINS, label: i18n.t('contains') },
    { value: OPERATOR_NOT_CONTAINS, label: i18n.t('does not contain') },
    { value: OPERATOR_IS, label: i18n.t('exactly') },
    { value: OPERATOR_IS_NOT, label: i18n.t('is not') },
    { value: OPERATOR_STARTS_WITH, label: i18n.t('starts with') },
    { value: OPERATOR_ENDS_WITH, label: i18n.t('ends with') },
]

const getNumberOperators = () => [
    { value: OPERATOR_BETWEEN, label: i18n.t('between') },
    { value: OPERATOR_EQUAL, label: i18n.t('equal to (=)') },
    { value: OPERATOR_NOT_EQUAL, label: i18n.t('not equal to (≠)') },
    { value: OPERATOR_GREATER, label: i18n.t('greater than (>)') },
    {
        value: OPERATOR_GREATER_OR_EQUAL,
        label: i18n.t('greater than or equal to (≥)'),
    },
    { value: OPERATOR_LESS, label: i18n.t('less than (<)') },
    {
        value: OPERATOR_LESS_OR_EQUAL,
        label: i18n.t('less than or equal to (≤)'),
    },
]

// The date and time operators that compare to one value
const getOrderedOperators = () => [
    { value: OPERATOR_ON, label: i18n.t('exactly') },
    { value: OPERATOR_NOT_ON, label: i18n.t('is not') },
    { value: OPERATOR_AFTER, label: i18n.t('after') },
    { value: OPERATOR_ON_OR_AFTER, label: i18n.t('after or including') },
    { value: OPERATOR_BEFORE, label: i18n.t('before') },
    { value: OPERATOR_ON_OR_BEFORE, label: i18n.t('before or including') },
]

const getDateOperators = () => [
    { value: OPERATOR_BETWEEN, label: i18n.t('between') },
    ...getOrderedOperators(),
]

const getTimeOperators = () => [
    { value: OPERATOR_BETWEEN, label: i18n.t('between') },
    {
        value: OPERATOR_BETWEEN_ACROSS_MIDNIGHT,
        label: i18n.t('between, across midnight'),
    },
    ...getOrderedOperators(),
]

const OPERATORS = {
    [FILTER_TEXT]: getTextOperators,
    [FILTER_NUMBER]: getNumberOperators,
    [FILTER_DATE]: getDateOperators,
    [FILTER_TIME]: getTimeOperators,
}

const getListOperators = () => [
    { value: OPERATOR_IN, label: i18n.t('is one of') },
    { value: OPERATOR_NOT_IN, label: i18n.t('is not one of') },
]

const getEmptyOperators = () => [
    { value: OPERATOR_EMPTY, label: i18n.t('is empty') },
    { value: OPERATOR_NOT_EMPTY, label: i18n.t('is not empty') },
]

// The operators offered for a kind of column, in the menu's order
export const getOperators = (filterType, isListOnly) =>
    isListOnly
        ? getListOperators()
        : [
              ...(OPERATORS[filterType]?.() ?? []),
              ...getListOperators(),
              ...getEmptyOperators(),
          ]
