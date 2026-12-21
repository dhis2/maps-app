import i18n from '@dhis2/d2-i18n'
import { Button, IconCross16, Popover } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from 'react'
import { useDispatch } from 'react-redux'
import { clearDataFilter, setDataFilter } from '../../../actions/dataFilters.js'
import { OPERATOR_IN } from '../../../constants/dataTable.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import {
    isListOnlyColumn,
    isMonospaceColumn,
    isPresetValueColumn,
} from '../../../util/dataTable.js'
import {
    getFilterError,
    isEmptyFilter,
    isSameFilter,
    normalizeFilter,
} from '../../../util/filter.js'
import {
    countKeptRows,
    countValuesHiddenByOtherFilters,
    getListedValues,
    toAppliedFilter,
} from '../../../util/filterValues.js'
import { formatWithSeparator } from '../../../util/numbers.js'
import ConditionRow from './ConditionRow.jsx'
import { getOperators } from './filterOperators.js'
import styles from './styles/Filters.module.css'
import useFilterValues from './useFilterValues.js'
import ValueList from './ValueList.jsx'

// A new filter opens on "is one of" for columns of preset values, else on the first operator
const getDraft = (filter, { header, filterType, operators }) => ({
    type: filterType,
    operator: isPresetValueColumn(header) ? OPERATOR_IN : operators[0].value,
    value: '',
    values: [],
    ...filter,
})

const ANNOUNCE_DELAY_MS = 500

// Screen readers hear the row count once the user stops typing, not at every key
const useAnnouncedText = (text) => {
    const [announced, setAnnounced] = useState(text)
    useEffect(() => {
        const timeout = setTimeout(() => setAnnounced(text), ANNOUNCE_DELAY_MS)
        return () => clearTimeout(timeout)
    }, [text])
    return announced
}

const FilterPopover = ({
    anchorRef,
    layerId,
    header,
    filterType,
    column,
    filter,
    onClose,
}) => {
    const { name, dataKey, renderer } = header
    const dispatch = useDispatch()
    const { allValues, values, matchOnLabel, getLabel } = useFilterValues({
        header,
        ...column,
    })
    const operators = getOperators(filterType, isListOnlyColumn(header))
    // The filter keeps the column's rounding, so the map filters on the numbers the cells show
    const [draft, setDraft] = useState(() => ({
        ...getDraft(filter, { header, filterType, operators }),
        ...(header.decimals === undefined ? {} : { decimals: header.decimals }),
    }))
    const bodyRef = useRef(null)
    const sizedOperatorRef = useRef(draft.operator)
    const titleId = useId()

    useKeyDown('Escape', onClose)

    // Above its column, the popover hangs from its bottom edge: a body that shrinks
    // while the user types would move the operator select, so it only grows, until
    // another operator brings other fields
    useLayoutEffect(() => {
        const body = bodyRef.current
        if (!body) {
            return
        }
        if (sizedOperatorRef.current !== draft.operator) {
            sizedOperatorRef.current = draft.operator
            body.style.minHeight = ''
        }
        body.style.minHeight = `${body.offsetHeight}px`
    })

    const applied = normalizeFilter(
        toAppliedFilter(draft, { matchOnLabel, allValues })
    )
    const error = getFilterError(draft)
    const canApply = !isSameFilter(applied, filter) && !error
    // A condition with an error keeps every row until it is fixed
    const keptCount = countKeptRows(values, error ? null : applied)
    const totalCount = countKeptRows(values, null)
    const listed = getListedValues(values, draft.values, {
        allValues,
        getLabel,
    })
    const hiddenValueCount = countValuesHiddenByOtherFilters(
        allValues,
        values,
        draft.values
    )
    const formatCount = (count) =>
        formatWithSeparator(count, column.keyAnalysisDigitGroupSeparator)
    const rowCountText = i18n.t('{{kept}} of {{total}} rows', {
        kept: formatCount(keptCount),
        total: formatCount(totalCount),
    })
    const announcedRowCount = useAnnouncedText(rowCountText)

    // The draft keeps every value typed or picked, so switching operators back and forth loses none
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
            observePopperResize
            arrow={false}
            maxWidth={320}
            onClickOutside={onClose}
            dataTest="data-table-filter-popover"
        >
            <form
                className={styles.popover}
                onSubmit={apply}
                aria-label={i18n.t('Filter by {{- column}}', { column: name })}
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
                <div className={styles.popoverBody} ref={bodyRef}>
                    <ConditionRow
                        filterType={filterType}
                        operators={operators}
                        columnName={name}
                        name={`data-table-filter-operator-${dataKey}`}
                        titleId={titleId}
                        draft={draft}
                        valueList={
                            <ValueList
                                operator={draft.operator}
                                listed={listed}
                                picked={draft.values}
                                hiddenValueCount={hiddenValueCount}
                                formatCount={formatCount}
                                renderer={renderer}
                                isMonospace={isMonospaceColumn(header)}
                                onChange={(picked) =>
                                    updateDraft({ values: picked })
                                }
                            />
                        }
                        onChange={updateDraft}
                        onClose={onClose}
                    />
                </div>
                <div className={styles.popoverFooter}>
                    <span
                        className={styles.preview}
                        data-test="data-table-filter-preview"
                    >
                        {rowCountText}
                    </span>
                    <span
                        className={styles.visuallyHidden}
                        aria-live="polite"
                        data-test="data-table-filter-preview-announced"
                    >
                        {announcedRowCount}
                    </span>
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
    column: PropTypes.shape({
        rows: PropTypes.array.isRequired,
        filters: PropTypes.object,
        keyAnalysisDigitGroupSeparator: PropTypes.string,
        legendItems: PropTypes.array,
        orgUnitIdToName: PropTypes.instanceOf(Map),
        sortDirection: PropTypes.string,
        sortField: PropTypes.string,
    }).isRequired,
    filterType: PropTypes.string.isRequired,
    header: PropTypes.shape({
        dataKey: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        decimals: PropTypes.number,
        renderer: PropTypes.string,
    }).isRequired,
    layerId: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    filter: PropTypes.object,
}

export default FilterPopover
