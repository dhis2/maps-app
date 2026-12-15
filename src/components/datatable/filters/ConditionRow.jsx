import i18n from '@dhis2/d2-i18n'
import { Help, Input, SingleSelectField, SingleSelectOption } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import {
    FILTER_NUMBER,
    OPERATOR_BETWEEN,
} from '../../../constants/dataTable.js'
import { getFilterMessage, hasFilterMessages } from '../../../util/filter.js'
import { getOperators } from './filterOperators.js'
import styles from './styles/Filters.module.css'

const INPUT_TYPES = {
    [FILTER_NUMBER]: 'number',
}

// A condition value
const ValueInput = ({ inputType, onChange, ...props }) => (
    <Input
        dense
        type={inputType}
        {...props}
        onChange={({ value }) => onChange(value)}
    />
)

ValueInput.propTypes = {
    onChange: PropTypes.func.isRequired,
    inputType: PropTypes.string,
}

const getPlaceholders = (filterType) =>
    filterType === FILTER_NUMBER
        ? { value: i18n.t('Number'), from: i18n.t('From'), to: i18n.t('To') }
        : { value: i18n.t('Text'), from: i18n.t('From'), to: i18n.t('To') }

// The condition of a column filter: an operator for the column's kind of values, and its value
const ConditionRow = ({ filterType, draft, onChange }) => {
    const isBetween = draft.operator === OPERATOR_BETWEEN
    const inputType = INPUT_TYPES[filterType] ?? 'text'
    const placeholders = getPlaceholders(filterType)
    const message = getFilterMessage(draft)
    // Errors wait until the user leaves a field or presses Enter, and hide again while they type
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
        <div className={styles.stack}>
            <SingleSelectField
                dense
                label={i18n.t('Condition')}
                selected={draft.operator}
                onChange={({ selected }) => onChange({ operator: selected })}
                dataTest="data-table-filter-operator"
            >
                {getOperators(filterType).map(({ value, label }) => (
                    <SingleSelectOption
                        key={value}
                        value={value}
                        label={label}
                    />
                ))}
            </SingleSelectField>
            <div className={styles.conditionInputs}>
                <ValueInput
                    inputType={inputType}
                    initialFocus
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
            {/* The line stays empty until a note shows, so the popover keeps its size */}
            {hasFilterMessages(filterType) && (
                <Help
                    error={!!error}
                    className={styles.conditionError}
                    dataTest="data-table-filter-note"
                >
                    {error ?? hint ?? '\u00a0'}
                </Help>
            )}
        </div>
    )
}

ConditionRow.propTypes = {
    draft: PropTypes.object.isRequired,
    filterType: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
}

export default ConditionRow
