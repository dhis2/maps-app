import i18n from '@dhis2/d2-i18n'
import {
    DataTableRow,
    DataTableCell,
    DataTableColumnHeader,
    ComponentCover,
    CenteredContent,
    CircularLoader,
} from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useCallback, useMemo, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { TableVirtuoso } from 'react-virtuoso'
import { setDataTableSort } from '../../actions/dataTable.js'
import { highlightFeature } from '../../actions/feature.js'
import { editLayer, setForceClientCluster } from '../../actions/layers.js'
import { SORT_ASCENDING } from '../../constants/dataTable.js'
import { GEOJSON_URL_LAYER } from '../../constants/layers.js'
import {
    getActiveDataTableLayerId,
    getFilterType,
    getNextSorting,
    getRowId,
    hasActiveDataTableFilters,
    isFilterable,
    isHighlightedRow,
    shouldClearFeatureHighlight,
} from '../../util/dataTable.js'
import { useCachedData } from '../cachedDataProvider/CachedDataProvider.jsx'
import RowCells from './cells/RowCells.jsx'
import ColumnHeader from './ColumnHeader.jsx'
import ActiveFiltersBar from './filters/ActiveFiltersBar.jsx'
import FilterButton from './filters/FilterButton.jsx'
import RowActions from './RowActions.jsx'
import styles from './styles/DataTable.module.css'
import TableMessage from './TableMessage.jsx'
import TableComponents from './TableVirtuosoComponents.jsx'
import { useColumnWidths } from './useColumnWidths.js'
import { useRowActions } from './useRowActions.js'
import { useTableData } from './useTableData.js'

const TABLE_STYLE = { height: '100%', width: '100%' }
const ACTIONS_WIDTH = 64
const DEFAULT_SORTING = { sortField: 'name', sortDirection: SORT_ASCENDING }
const VIEWPORT_OVERSCAN = { top: 400, bottom: 400 }

const Table = ({
    availableWidth,
    onCountChange,
    onHeadersChange,
    onClearFilters,
}) => {
    const {
        systemSettings: { keyAnalysisDigitGroupSeparator },
    } = useCachedData()

    const { mapViews } = useSelector((state) => state.map)
    const activeLayerId = useSelector((state) =>
        getActiveDataTableLayerId(state.dataTable)
    )

    const dispatch = useDispatch()
    const feature = useSelector((state) => state.feature)
    const virtuosoRef = useRef(null)

    const layer = mapViews.find((l) => l.id === activeLayerId)
    const {
        id: layerId,
        dataFilters,
        dataTableSort: { sortField, sortDirection } = DEFAULT_SORTING,
    } = layer

    const sortData = useCallback(
        ({ name }) => {
            dispatch(
                setDataTableSort(
                    layerId,
                    getNextSorting(name, { sortField, sortDirection })
                )
            )
        },
        [dispatch, layerId, sortField, sortDirection]
    )

    // Read via ref rather than a dependency, so this callback stays stable
    // across hovers instead of getting a new identity on every single mouse-enter
    const featureRef = useRef(feature)
    featureRef.current = feature

    const setFeatureHighlight = useCallback(
        (row) => {
            const id = getRowId(row)
            const currentFeature = featureRef.current

            if (!id || !currentFeature || id !== currentFeature.id) {
                dispatch(
                    highlightFeature(
                        id
                            ? {
                                  id,
                                  layerId: layer.id,
                                  origin: 'table',
                              }
                            : null
                    )
                )
            }
        },
        [dispatch, layer.id]
    )
    const clearFeatureHighlight = useCallback(
        (event) => {
            if (shouldClearFeatureHighlight(event)) {
                dispatch(highlightFeature(null))
            }
        },
        [dispatch]
    )

    const {
        headers,
        visibleHeaders,
        rows,
        isLoading,
        loadingReason,
        error,
        noDataMessage,
        totalCount,
        filteredCount,
        orgUnitIdToName,
        filterRows,
    } = useTableData({ layer, sortField, sortDirection })

    const isBusy = isLoading || layer.isLoaded === false || !!layer.isLoading

    // Columns are listed once loaded: an event layer adds its data elements last
    useEffect(() => {
        onHeadersChange?.(isBusy ? null : headers, layer.id)
    }, [onHeadersChange, isBusy, headers, layer.id])

    // Hiding the sorted column returns the table to its opening order
    useEffect(() => {
        if (
            !isBusy &&
            headers &&
            sortField &&
            sortField !== DEFAULT_SORTING.sortField &&
            !visibleHeaders.some((h) => h.dataKey === sortField)
        ) {
            dispatch(setDataTableSort(layerId, undefined))
        }
    }, [dispatch, layerId, isBusy, headers, visibleHeaders, sortField])

    const rendererByDataKey = useMemo(
        () => new Map(visibleHeaders.map((h) => [h.dataKey, h.renderer])),
        [visibleHeaders]
    )

    const typeByDataKey = useMemo(
        () => new Map(visibleHeaders.map((h) => [h.dataKey, h.type])),
        [visibleHeaders]
    )

    // What a column's filter popover counts its values from
    const filterColumn = useMemo(
        () => ({
            rows: filterRows ?? [],
            filters: dataFilters,
            orgUnitIdToName,
            keyAnalysisDigitGroupSeparator,
            sortField,
            sortDirection,
            legendItems: layer.legend?.items,
        }),
        [
            filterRows,
            dataFilters,
            orgUnitIdToName,
            keyAnalysisDigitGroupSeparator,
            sortField,
            sortDirection,
            layer.legend?.items,
        ]
    )

    const { headerRowRef, columnWidths } = useColumnWidths({
        availableWidth,
        headers: visibleHeaders,
        error,
        fixedLastWidth: ACTIONS_WIDTH,
    })
    const { canZoomTo, zoomTo, openProfile } = useRowActions(
        layer,
        keyAnalysisDigitGroupSeparator
    )

    useEffect(() => {
        onCountChange?.(totalCount, filteredCount)
    }, [onCountChange, totalCount, filteredCount])

    // "Show in data table" in a map popup scrolls to the feature's row, once per click,
    // so sorting or filtering afterwards doesn't scroll back to it
    const scrolledFeatureRef = useRef(null)
    useEffect(() => {
        if (
            feature?.origin !== 'popup' ||
            feature.layerId !== layerId ||
            feature === scrolledFeatureRef.current ||
            !rows
        ) {
            return
        }
        const index = rows.findIndex((row) => getRowId(row) === feature.id)
        if (index === -1) {
            return
        }
        // The table may have just opened: let it measure its rows first
        const timeout = setTimeout(() => {
            scrolledFeatureRef.current = feature
            virtuosoRef.current?.scrollToIndex({ index, align: 'center' })
        }, 300)
        return () => clearTimeout(timeout)
    }, [feature, layerId, rows])

    const hasActiveFilters = hasActiveDataTableFilters({
        dataFilters: layer.dataFilters,
    })

    const showServerClusterAction =
        layer.serverCluster && !layer.forceClientCluster

    // Without any row there is nothing to sort or filter
    const areControlsDisabled = isBusy || totalCount === 0

    const onForceClientCluster = useCallback(
        () => dispatch(setForceClientCluster(layer.id)),
        [dispatch, layer.id]
    )

    const tableContext = useMemo(
        () => ({
            onMouseEnter: setFeatureHighlight,
            onMouseLeave: clearFeatureHighlight,
            layout: columnWidths.length > 0 ? 'fixed' : 'auto',
            totalCount,
            isBusy,
            noDataMessage,
            hasActiveFilters,
            onClearFilters,
            showServerClusterAction,
            onForceClientCluster,
        }),
        [
            setFeatureHighlight,
            clearFeatureHighlight,
            columnWidths,
            totalCount,
            isBusy,
            noDataMessage,
            hasActiveFilters,
            onClearFilters,
            showServerClusterAction,
            onForceClientCluster,
        ]
    )

    const computeItemKey = useCallback(
        (index, row) => getRowId(row) ?? index,
        []
    )

    const fixedHeaderContent = useCallback(
        () => (
            <DataTableRow ref={headerRowRef}>
                {visibleHeaders.map((header, index) => {
                    const { name, dataKey, type } = header

                    return (
                        <ColumnHeader
                            className={styles.columnHeader}
                            key={`${dataKey}-${index}`}
                            name={name}
                            dataKey={dataKey}
                            sortDirection={
                                dataKey === sortField ? sortDirection : null
                            }
                            onSort={sortData}
                            disabled={areControlsDisabled}
                            filterButton={
                                isFilterable(type) && (
                                    <FilterButton
                                        layerId={layerId}
                                        header={header}
                                        filterType={getFilterType(header)}
                                        column={filterColumn}
                                        filter={dataFilters?.[dataKey]}
                                        disabled={areControlsDisabled}
                                    />
                                )
                            }
                            width={
                                columnWidths.length > 0
                                    ? `${columnWidths[index]}px`
                                    : 'auto'
                            }
                        />
                    )
                })}
                <DataTableColumnHeader
                    className={styles.actionsHeader}
                    width={`${ACTIONS_WIDTH}px`}
                >
                    <span className={styles.srOnly}>{i18n.t('Actions')}</span>
                </DataTableColumnHeader>
            </DataTableRow>
        ),
        [
            sortData,
            sortField,
            sortDirection,
            visibleHeaders,
            columnWidths,
            headerRowRef,
            layerId,
            dataFilters,
            filterColumn,
            areControlsDisabled,
        ]
    )

    const itemContent = useCallback(
        (_, row) => {
            const rowId = getRowId(row)
            return (
                <>
                    <RowCells
                        row={row}
                        visibleHeaders={visibleHeaders}
                        hoveredFeature={feature}
                        layerId={layer.id}
                        rendererByDataKey={rendererByDataKey}
                        typeByDataKey={typeByDataKey}
                        keyAnalysisDigitGroupSeparator={
                            keyAnalysisDigitGroupSeparator
                        }
                        orgUnitIdToName={orgUnitIdToName}
                    />
                    <DataTableCell
                        staticStyle
                        className={cx(styles.actionsCell, {
                            [styles.highlighted]: isHighlightedRow({
                                feature,
                                rowId,
                                layerId: layer.id,
                            }),
                        })}
                    >
                        <RowActions
                            onOpenProfile={
                                openProfile && (() => openProfile(rowId))
                            }
                            onZoomTo={
                                canZoomTo(rowId)
                                    ? () => zoomTo(rowId)
                                    : undefined
                            }
                        />
                    </DataTableCell>
                </>
            )
        },
        [
            canZoomTo,
            zoomTo,
            openProfile,
            visibleHeaders,
            feature,
            layer.id,
            rendererByDataKey,
            typeByDataKey,
            keyAnalysisDigitGroupSeparator,
            orgUnitIdToName,
        ]
    )

    const loadingCover = isBusy && (
        <ComponentCover translucent>
            <CenteredContent>
                <div className={styles.loadingContent}>
                    <CircularLoader invert />
                    {loadingReason && (
                        <span className={styles.loadingReason}>
                            {loadingReason}
                        </span>
                    )}
                </div>
            </CenteredContent>
        </ComponentCover>
    )

    // A loading layer has no rows yet: its message waits for the end of the load
    if (error) {
        return isBusy ? (
            loadingCover
        ) : (
            <TableMessage
                {...error}
                action={
                    layer.layer === GEOJSON_URL_LAYER
                        ? undefined
                        : {
                              label: i18n.t('Edit layer'),
                              onClick: () => dispatch(editLayer(layer)),
                          }
                }
            />
        )
    }

    return (
        <>
            <div className={styles.tableLayout}>
                <ActiveFiltersBar
                    layerId={layerId}
                    filters={dataFilters}
                    headers={headers}
                    column={filterColumn}
                />
                <div className={styles.tableBody}>
                    <TableVirtuoso
                        ref={virtuosoRef}
                        context={tableContext}
                        components={TableComponents}
                        style={TABLE_STYLE}
                        data={rows}
                        computeItemKey={computeItemKey}
                        increaseViewportBy={VIEWPORT_OVERSCAN}
                        fixedHeaderContent={fixedHeaderContent}
                        itemContent={itemContent}
                    />
                </div>
            </div>
            {loadingCover}
        </>
    )
}

Table.propTypes = {
    availableWidth: PropTypes.number,
    onClearFilters: PropTypes.func,
    onCountChange: PropTypes.func,
    onHeadersChange: PropTypes.func,
}

export default Table
