import i18n from '@dhis2/d2-i18n'
import { Help, Input, SimpleSingleSelect } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useRef, useState } from 'react'
import { OPERATOR_EMPTY } from '../../../constants/dataTable.js'
import { isEmptyOperator } from '../../../util/filter.js'
import { getOperators } from './filterOperators.js'
import OperatorOption, { CheckedOperatorOption } from './OperatorOption.jsx'
import styles from './styles/Filters.module.css'

const getEmptyHint = (operator) =>
    operator === OPERATOR_EMPTY
        ? i18n.t('Keeps the rows with no value.')
        : i18n.t('Leaves out the rows with no value.')

const getComboBox = (element) => element.querySelector('[role="combobox"]')

const isMenuOpen = (element) =>
    getComboBox(element)?.getAttribute('aria-expanded') === 'true'

// The operator of a column filter, from the list for the column's filter type, and the value inputs it uses
const ConditionRow = ({
    filterType,
    name,
    titleId,
    draft,
    onChange,
    onClose,
}) => {
    const rowRef = useRef()
    // Goes up each time an operator is picked from the open menu, to move focus to the first value input, or to the select for is empty and is not empty
    const [focusRequest, setFocusRequest] = useState(0)
    const operators = getOperators(filterType)
    const selected = operators.find(({ value }) => value === draft.operator)
    const options = operators.map((option) => ({
        ...option,
        component: option === selected ? CheckedOperatorOption : OperatorOption,
    }))

    useEffect(() => {
        const row = rowRef.current
        ;(row.querySelector('input') ?? getComboBox(row))?.focus()
    }, [focusRequest])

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
            {isEmptyOperator(draft.operator) ? (
                <Help dataTest="data-table-filter-empty-hint">
                    {getEmptyHint(draft.operator)}
                </Help>
            ) : (
                <div className={styles.conditionInputs}>
                    <Input
                        dense
                        placeholder={i18n.t('Text')}
                        value={draft.value ?? ''}
                        onChange={({ value }) => onChange({ value })}
                        dataTest="data-table-filter-value"
                    />
                </div>
            )}
        </div>
    )
}

ConditionRow.propTypes = {
    draft: PropTypes.object.isRequired,
    filterType: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    titleId: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
}

export default ConditionRow
