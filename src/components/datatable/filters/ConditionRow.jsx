import i18n from '@dhis2/d2-i18n'
import { Help, Input, SimpleSingleSelect } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useRef, useState } from 'react'
import {
    FILTER_DATE,
    FILTER_NUMBER,
    FILTER_TIME,
    OPERATOR_EMPTY,
} from '../../../constants/dataTable.js'
import { DEFAULT_CALENDAR } from '../../../util/date.js'
import {
    getFilterMessage,
    hasFilterMessages,
    isEmptyOperator,
    isListOperator,
    needsSecondValue,
} from '../../../util/filter.js'
import { useCachedData } from '../../cachedDataProvider/CachedDataProvider.jsx'
import DateInput from './DateInput.jsx'
import OperatorOption, { CheckedOperatorOption } from './OperatorOption.jsx'
import styles from './styles/Filters.module.css'
import TimeInput from './TimeInput.jsx'

const INPUT_TYPES = {
    [FILTER_NUMBER]: 'number',
}

// The app's date picker for dates, a masked text input for times
const ValueInput = ({ filterType, inputType, onChange, ...props }) => {
    if (filterType === FILTER_DATE) {
        return <DateInput {...props} onChange={onChange} />
    }
    if (filterType === FILTER_TIME) {
        return <TimeInput {...props} onChange={onChange} />
    }
    return (
        <Input
            dense
            type={inputType}
            {...props}
            onChange={({ value }) => onChange(value)}
        />
    )
}

ValueInput.propTypes = {
    filterType: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    inputType: PropTypes.string,
}

const getPlaceholders = (filterType) =>
    filterType === FILTER_NUMBER
        ? { value: i18n.t('Number'), from: i18n.t('From'), to: i18n.t('To') }
        : { value: i18n.t('Text'), from: i18n.t('From'), to: i18n.t('To') }

// The value inputs of the operator, with a hint for a missing value and an error for an invalid one
const ConditionInputs = ({ filterType, draft, onChange }) => {
    const { periodsSettings } = useCachedData()
    const isBetween = needsSecondValue(draft)
    // As in the layer dialogs, where the instance uses another calendar
    const showsIsoDateNote =
        filterType === FILTER_DATE &&
        !!periodsSettings?.calendar &&
        periodsSettings.calendar !== DEFAULT_CALENDAR
    const inputType = INPUT_TYPES[filterType] ?? 'text'
    const placeholders = getPlaceholders(filterType)
    const message = getFilterMessage(draft)
    // Errors wait until the user leaves an input or presses Enter, and hide again while they type
    const [showsError, setShowsError] = useState(false)
    const error = message?.isError && showsError ? message.text : null
    const hint = message && !message.isError ? message.text : null

    const inputEvents = {
        onBlur: () => setShowsError(true),
        onKeyDown: (_, event) => {
            if (event?.key === 'Enter') {
                setShowsError(true)
            }
        },
    }
    const changeValue = (changes) => {
        setShowsError(false)
        onChange(changes)
    }

    return (
        <>
            <div className={styles.conditionInputs}>
                <ValueInput
                    filterType={filterType}
                    inputType={inputType}
                    placeholder={
                        isBetween ? placeholders.from : placeholders.value
                    }
                    value={draft.value ?? ''}
                    onChange={(value) => changeValue({ value })}
                    {...inputEvents}
                    dataTest="data-table-filter-value"
                />
                {isBetween && (
                    <>
                        <span className={styles.and}>{i18n.t('and')}</span>
                        <ValueInput
                            filterType={filterType}
                            inputType={inputType}
                            placeholder={placeholders.to}
                            value={draft.value2 ?? ''}
                            error={!!error}
                            onChange={(value2) => changeValue({ value2 })}
                            {...inputEvents}
                            dataTest="data-table-filter-value2"
                        />
                    </>
                )}
            </div>
            {/* The line stays empty until a hint or an error shows, so the popover keeps its size */}
            {hasFilterMessages(filterType) && (
                <Help
                    error={!!error}
                    className={styles.conditionError}
                    dataTest="data-table-filter-note"
                >
                    {error ?? hint ?? '\u00a0'}
                </Help>
            )}
            {showsIsoDateNote && (
                <Help className={styles.conditionError}>
                    {i18n.t(
                        'Dates must be entered using the ISO 8601 (Gregorian) date format.'
                    )}
                </Help>
            )}
        </>
    )
}

ConditionInputs.propTypes = {
    draft: PropTypes.object.isRequired,
    filterType: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
}

const getEmptyHint = (operator) =>
    operator === OPERATOR_EMPTY
        ? i18n.t('Keeps the rows with no value.')
        : i18n.t('Leaves out the rows with no value.')

const getComboBox = (element) => element.querySelector('[role="combobox"]')

const isMenuOpen = (element) =>
    getComboBox(element)?.getAttribute('aria-expanded') === 'true'

// A date input opens its calendar on focus, which would cover the select
const getFirstField = (row, filterType) => {
    const input = row.querySelector('input')
    const isDateInput =
        filterType === FILTER_DATE &&
        !!input?.closest('[data-test="data-table-filter-value"]')
    return input && !isDateInput ? input : getComboBox(row)
}

// The operator of a column filter, from the list for the column's filter type, and the value inputs
// or the list of values it uses
const ConditionRow = ({
    filterType,
    operators,
    name,
    titleId,
    draft,
    valueList,
    onChange,
    onClose,
}) => {
    const rowRef = useRef()
    // Goes up each time an operator is picked from the open menu, to move focus to the first input
    // under the select (a value, the search box or a checkbox), or to the select for is empty, is not empty and dates
    const [focusRequest, setFocusRequest] = useState(0)
    const selected = operators.find(({ value }) => value === draft.operator)
    const options = operators.map((option) => ({
        ...option,
        component: option === selected ? CheckedOperatorOption : OperatorOption,
    }))

    useEffect(() => {
        getFirstField(rowRef.current, filterType)?.focus()
    }, [focusRequest, filterType])

    // SimpleSingleSelect stops every keydown from propagating, so the popover's Escape listener never receives this one
    const closeOnEscape = (event) => {
        if (event.key === 'Escape' && !isMenuOpen(rowRef.current)) {
            onClose()
        }
    }

    // Arrow keys on the closed select also change the operator, and focus stays on the select
    const changeOperator = (option) => {
        const isMenuChoice = isMenuOpen(rowRef.current)
        onChange({ operator: option.value })
        if (isMenuChoice) {
            setFocusRequest((count) => count + 1)
        }
    }

    const renderOperatorFields = () => {
        if (isListOperator(draft.operator)) {
            return valueList
        }
        if (isEmptyOperator(draft.operator)) {
            return (
                <Help dataTest="data-table-filter-empty-hint">
                    {getEmptyHint(draft.operator)}
                </Help>
            )
        }
        return (
            <ConditionInputs
                filterType={filterType}
                draft={draft}
                onChange={onChange}
            />
        )
    }

    return (
        <div className={styles.stack} ref={rowRef}>
            <div onKeyDownCapture={closeOnEscape}>
                <SimpleSingleSelect
                    dense
                    className={styles.operatorSelect}
                    name={name}
                    labelledBy={titleId}
                    options={options}
                    selected={selected}
                    onChange={changeOperator}
                    dataTest="data-table-filter-operator"
                />
            </div>
            {renderOperatorFields()}
        </div>
    )
}

ConditionRow.propTypes = {
    draft: PropTypes.object.isRequired,
    filterType: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    operators: PropTypes.arrayOf(PropTypes.object).isRequired,
    titleId: PropTypes.string.isRequired,
    valueList: PropTypes.node.isRequired,
    onChange: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
}

export default ConditionRow
