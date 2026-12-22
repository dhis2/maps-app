import i18n from '@dhis2/d2-i18n'
import {
    FILTER_TEXT,
    OPERATOR_CONTAINS,
    OPERATOR_EMPTY,
    OPERATOR_ENDS_WITH,
    OPERATOR_IS,
    OPERATOR_IS_NOT,
    OPERATOR_NOT_CONTAINS,
    OPERATOR_NOT_EMPTY,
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

const OPERATORS = {
    [FILTER_TEXT]: getTextOperators,
}

const getEmptyOperators = () => [
    { value: OPERATOR_EMPTY, label: i18n.t('is empty') },
    { value: OPERATOR_NOT_EMPTY, label: i18n.t('is not empty') },
]

// The operators offered for a kind of column, the default first
export const getOperators = (filterType) => [
    ...(OPERATORS[filterType]?.() ?? []),
    ...getEmptyOperators(),
]
