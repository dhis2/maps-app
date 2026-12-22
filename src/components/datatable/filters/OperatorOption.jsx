import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import styles from './styles/Filters.module.css'

// The checkmark of @dhis2/ui SingleSelect, which @dhis2/ui does not export as an icon
const CHECKMARK_PATH =
    'M3.63209 7.83214C3.27209 7.47214 2.72009 7.47214 2.36009 7.83214C2.00009 8.19214 2.00009 8.74414 2.36009 9.10414L5.62409 12.3681C5.98409 12.7281 6.53609 12.7281 6.89609 12.3681L14.6481 4.64014C15.0081 4.28014 15.0081 3.72814 14.6481 3.36814C14.2881 3.00814 13.7361 3.00814 13.3521 3.36814L6.27209 10.4721L3.63209 7.83214Z'

// An option of the operator select, drawn like the options of @dhis2/ui SingleSelect
const OperatorOption = ({ label, highlighted, checked }) => (
    <span
        className={cx(styles.operatorOption, {
            [styles.operatorOptionHighlighted]: highlighted,
        })}
    >
        <span className={styles.operatorCheckmark}>
            {checked && (
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    data-test="data-table-filter-operator-checkmark"
                >
                    <path d={CHECKMARK_PATH} fill="var(--colors-teal700)" />
                </svg>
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
