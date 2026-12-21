import i18n from '@dhis2/d2-i18n'
import {
    FILTER_NUMBER,
    FILTER_TEXT,
    OPERATOR_BETWEEN,
    OPERATOR_CONTAINS,
    OPERATOR_EMPTY,
    OPERATOR_ENDS_WITH,
    OPERATOR_EQUAL,
    OPERATOR_FIND,
    OPERATOR_GREATER,
    OPERATOR_GREATER_OR_EQUAL,
    OPERATOR_IS,
    OPERATOR_IS_NOT,
    OPERATOR_LESS,
    OPERATOR_LESS_OR_EQUAL,
    OPERATOR_NOT_CONTAINS,
    OPERATOR_NOT_EMPTY,
    OPERATOR_NOT_EQUAL,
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

const OPERATORS = {
    [FILTER_TEXT]: getTextOperators,
    [FILTER_NUMBER]: getNumberOperators,
}

// "Find in list" comes last on text columns: never the default, the text is never saved
const getFindOperators = (filterType) =>
    filterType === FILTER_TEXT
        ? [{ value: OPERATOR_FIND, label: i18n.t('Find in list') }]
        : []

const getEmptyOperators = () => [
    { value: OPERATOR_EMPTY, label: i18n.t('is empty') },
    { value: OPERATOR_NOT_EMPTY, label: i18n.t('is not empty') },
]

// The operators offered for a kind of column, the default first
export const getOperators = (filterType) => [
    ...(OPERATORS[filterType]?.() ?? []),
    ...getFindOperators(filterType),
    ...getEmptyOperators(),
]
