import { IconCheckmark16 } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import styles from './styles/Filters.module.css'

// An option of the operator select, drawn like the options of @dhis2/ui SingleSelect
const OperatorOption = ({ label, highlighted, checked }) => (
    <span
        className={cx(styles.operatorOption, {
            [styles.operatorOptionHighlighted]: highlighted,
        })}
    >
        <span className={styles.operatorCheckmark}>
            {checked && (
                <IconCheckmark16
                    color="var(--colors-teal700)"
                    dataTest="data-table-filter-operator-checkmark"
                />
            )}
        </span>
        {label}
    </span>
)

OperatorOption.propTypes = {
    label: PropTypes.string.isRequired,
    checked: PropTypes.bool,
    highlighted: PropTypes.bool,
}

export const CheckedOperatorOption = (props) => (
    <OperatorOption {...props} checked />
)

export default OperatorOption
