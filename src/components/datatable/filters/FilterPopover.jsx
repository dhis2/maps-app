import i18n from '@dhis2/d2-i18n'
import { Button, IconCross16, Popover } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useId, useState } from 'react'
import { useDispatch } from 'react-redux'
import { clearDataFilter, setDataFilter } from '../../../actions/dataFilters.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import {
    getFilterError,
    isEmptyFilter,
    isSameFilter,
    normalizeFilter,
} from '../../../util/filter.js'
import ConditionRow from './ConditionRow.jsx'
import { getOperators } from './filterOperators.js'
import styles from './styles/Filters.module.css'

const getDraft = (filterType, filter) => ({
    type: filterType,
    operator: getOperators(filterType)[0]?.value,
    value: '',
    ...filter,
})

const FilterPopover = ({
    anchorRef,
    layerId,
    header,
    filterType,
    filter,
    onClose,
}) => {
    const { name, dataKey } = header
    const dispatch = useDispatch()
    // The filter keeps the column's rounding, so the map filters on the numbers the cells show
    const [draft, setDraft] = useState(() => ({
        ...getDraft(filterType, filter),
        ...(header.decimals === undefined ? {} : { decimals: header.decimals }),
    }))
    const titleId = useId()

    useKeyDown('Escape', onClose)

    const applied = normalizeFilter(draft)
    const error = getFilterError(draft)
    const canApply = !isSameFilter(applied, filter) && !error

    // The draft keeps every value typed, so switching operators back and forth loses none
    const updateDraft = (changes) =>
        setDraft((previous) => ({ ...previous, ...changes }))

    const apply = (event) => {
        event.preventDefault()
        if (!canApply) {
            return
        }
        dispatch(
            isEmptyFilter(applied)
                ? clearDataFilter(layerId, dataKey)
                : setDataFilter(layerId, dataKey, applied)
        )
        onClose()
    }

    const clear = () => {
        dispatch(clearDataFilter(layerId, dataKey))
        onClose()
    }

    return (
        <Popover
            reference={anchorRef}
            placement="bottom-start"
            arrow={false}
            maxWidth={320}
            onClickOutside={onClose}
            dataTest="data-table-filter-popover"
        >
            <form
                className={styles.popover}
                onSubmit={apply}
                aria-label={i18n.t('Filter by {{column}}', { column: name })}
            >
                <div className={styles.popoverHeader}>
                    <span id={titleId} className={styles.popoverTitle}>
                        <span className={styles.popoverTitleLabel}>
                            {i18n.t('Filter by')}
                        </span>{' '}
                        {name}
                    </span>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label={i18n.t('Close')}
                        data-test="data-table-filter-close"
                    >
                        <IconCross16 />
                    </button>
                </div>
                <div className={styles.popoverBody}>
                    <ConditionRow
                        filterType={filterType}
                        columnName={name}
                        name={`data-table-filter-operator-${dataKey}`}
                        titleId={titleId}
                        draft={draft}
                        onChange={updateDraft}
                        onClose={onClose}
                    />
                </div>
                <div className={styles.popoverFooter}>
                    <Button
                        small
                        secondary
                        disabled={!filter && isEmptyFilter(applied)}
                        onClick={clear}
                        dataTest="data-table-filter-clear"
                    >
                        {i18n.t('Clear')}
                    </Button>
                    <Button
                        small
                        primary
                        type="submit"
                        disabled={!canApply}
                        dataTest="data-table-filter-apply"
                    >
                        {i18n.t('Apply')}
                    </Button>
                </div>
            </form>
        </Popover>
    )
}

FilterPopover.propTypes = {
    anchorRef: PropTypes.object.isRequired,
    filterType: PropTypes.string.isRequired,
    header: PropTypes.shape({
        dataKey: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        decimals: PropTypes.number,
    }).isRequired,
    layerId: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    filter: PropTypes.object,
}

export default FilterPopover
