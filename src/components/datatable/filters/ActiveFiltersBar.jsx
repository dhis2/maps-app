import i18n from '@dhis2/d2-i18n'
import { Button, Chip } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import {
    clearDataFilter,
    clearDataFilters,
} from '../../../actions/dataFilters.js'
import {
    ICON_UNCLASSIFIED,
    RENDERER_ICON,
    TYPE_NUMBER,
} from '../../../constants/dataTable.js'
import { getFilterType } from '../../../util/dataTable.js'
import { getFilterSummary } from '../../../util/filterSummary.js'
import { getIconLabel } from '../../../util/filterValues.js'
import { formatCellText } from '../../../util/tableCells.js'
import FilterPopover from './FilterPopover.jsx'
import styles from './styles/Filters.module.css'

// Picked values read as in the value list
const getKeyFormatter = ({ renderer, type, dataKey }, column) => {
    if (renderer === RENDERER_ICON) {
        const unclassified = column.rows.find(
            (row) => row[dataKey] === ICON_UNCLASSIFIED
        )
        return (key) => getIconLabel(key, unclassified?.legend)
    }
    const { orgUnitIdToName, keyAnalysisDigitGroupSeparator } = column
    return (key) =>
        formatCellText(type === TYPE_NUMBER ? Number(key) : key, {
            renderer,
            type,
            orgUnitIdToName,
            keyAnalysisDigitGroupSeparator,
        })
}

// The chip opens its column's filter, so it can be edited even when the
// column is hidden or scrolled out of view
const FilterChip = ({ layerId, header, column, filter }) => {
    const dispatch = useDispatch()
    const anchorRef = useRef()
    const [isOpen, setIsOpen] = useState(false)
    const { name, dataKey } = header

    return (
        <span ref={anchorRef} className={styles.chipAnchor}>
            <Chip
                dense
                onClick={() => setIsOpen(true)}
                onRemove={() => dispatch(clearDataFilter(layerId, dataKey))}
                dataTest={`data-table-filter-chip-${dataKey}`}
            >
                <span className={styles.chipColumn}>{name}</span>{' '}
                {getFilterSummary(filter, getKeyFormatter(header, column))}
            </Chip>
            {isOpen && (
                <FilterPopover
                    anchorRef={anchorRef}
                    layerId={layerId}
                    header={header}
                    filterType={getFilterType(header)}
                    column={column}
                    filter={filter}
                    onClose={() => setIsOpen(false)}
                />
            )}
        </span>
    )
}

FilterChip.propTypes = {
    column: PropTypes.object.isRequired,
    filter: PropTypes.object.isRequired,
    header: PropTypes.shape({
        dataKey: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
    }).isRequired,
    layerId: PropTypes.string.isRequired,
}

const ActiveFiltersBar = ({ layerId, filters, headers, column }) => {
    const dispatch = useDispatch()
    const filtered = headers.filter(({ dataKey }) => filters?.[dataKey])

    if (!filtered.length) {
        return null
    }

    return (
        <div className={styles.filtersBar} data-test="data-table-filters-bar">
            {filtered.map((header) => (
                <FilterChip
                    key={header.dataKey}
                    layerId={layerId}
                    header={header}
                    column={column}
                    filter={filters[header.dataKey]}
                />
            ))}
            <Button
                small
                secondary
                onClick={() => dispatch(clearDataFilters(layerId))}
                dataTest="data-table-filters-clear-all"
            >
                {i18n.t('Clear all')}
            </Button>
        </div>
    )
}

ActiveFiltersBar.propTypes = {
    column: PropTypes.object.isRequired,
    headers: PropTypes.array.isRequired,
    layerId: PropTypes.string.isRequired,
    filters: PropTypes.object,
}

export default ActiveFiltersBar
