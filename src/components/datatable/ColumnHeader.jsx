import i18n from '@dhis2/d2-i18n'
import { DataTableColumnHeader } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { SortIcon } from '../core/icons.jsx'
import styles from './styles/DataTable.module.css'
import TopTooltip from './TopTooltip.jsx'

const ColumnHeader = ({
    name,
    dataKey,
    sortDirection,
    onSort,
    filterButton,
    disabled,
    ...columnHeaderProps
}) => {
    const sortLabel = i18n.t('Sort by {{- column}}', { column: name })

    return (
        <DataTableColumnHeader name={dataKey} {...columnHeaderProps}>
            <span className={styles.headerContent}>
                <span className={styles.headerTitle}>{name}</span>
                {filterButton}
                <TopTooltip content={sortLabel}>
                    <button
                        type="button"
                        className={styles.sortButton}
                        aria-label={sortLabel}
                        disabled={disabled}
                        data-test={`data-table-column-sort-button-${name}`}
                        onClick={() => onSort({ name: dataKey })}
                    >
                        <SortIcon direction={sortDirection} />
                    </button>
                </TopTooltip>
            </span>
        </DataTableColumnHeader>
    )
}

ColumnHeader.propTypes = {
    dataKey: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    onSort: PropTypes.func.isRequired,
    disabled: PropTypes.bool,
    filterButton: PropTypes.node,
    sortDirection: PropTypes.string,
}

export default ColumnHeader
