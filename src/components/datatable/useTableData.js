import i18n from '@dhis2/d2-i18n'
import { useDeferredValue, useMemo, useRef } from 'react'
import { useSelector } from 'react-redux'
import {
    RENDERER_ORG_UNIT,
    RENDERER_ORG_UNIT_NAME,
} from '../../constants/dataTable.js'
import {
    EVENT_LAYER,
    EARTH_ENGINE_LAYER,
    GEOJSON_URL_LAYER,
} from '../../constants/layers.js'
import useOptionSet from '../../hooks/useOptionSet.js'
import useOrgUnitAncestorNames from '../../hooks/useOrgUnitAncestorNames.js'
import { filterData } from '../../util/filter.js'
import { buildKnownOrgUnitNames } from '../../util/orgUnits.js'
import {
    buildRowCells,
    getColumnDistinctValues,
    getFilteredOrSortedKeys,
    getVisibleHeaders,
} from '../../util/tableColumns.js'
import {
    ERROR_NON_HOMOGENOUS_FEATURES,
    getLayerHeaders,
    getThematicPeriodDisplay,
} from '../../util/tableHeaders.js'
import { ERROR_NO_VALID_DATA, buildTableData } from '../../util/tableRows.js'
import {
    compareRows,
    getLegendRank,
    getOptionRank,
    isLegendColumn,
} from '../../util/tableSort.js'

const ERROR_NO_HEADERS = 'NO_HEADERS'

// External layers come with their features: editing the layer can't add any
const getNoDataMessage = (layerType) => ({
    title: i18n.t('No data to show'),
    description:
        layerType === GEOJSON_URL_LAYER
            ? i18n.t('This external layer has no features.')
            : i18n.t('This layer has no features for its current settings.'),
})

// The two last cases only happen on external layers, whose columns come from their features
const getErrorMessage = (code, layerType) => {
    switch (code) {
        case ERROR_NO_VALID_DATA:
            return getNoDataMessage(layerType)
        case ERROR_NON_HOMOGENOUS_FEATURES:
            return {
                title: i18n.t('Data table not available'),
                description: i18n.t(
                    'The data table cannot show an external layer with more than one geometry type.'
                ),
            }
        case ERROR_NO_HEADERS:
            return {
                title: i18n.t('No data to show'),
                description: i18n.t(
                    "This external layer's features have no properties to show."
                ),
            }
        default:
            return null
    }
}

const EMPTY_AGGREGATIONS = {}
const ROW_CELL_KEYS = new Set(['id', 'color', 'icon'])

export const useTableData = ({ layer, sortField, sortDirection }) => {
    const allAggregations = useSelector((state) => state.aggregations)
    const aggregations = allAggregations[layer.id] || EMPTY_AGGREGATIONS
    const externalPeriod = useSelector(
        (state) => state.ui?.activeTimelinePeriod
    )

    const errorCode = useRef(null)

    const {
        layer: layerType,
        aggregationType,
        legend,
        styleDataItem,
        labelDataItem,
        countEventsOutsideOrgUnits,
        data,
        dataWithoutCoords,
        dataFilters,
        dataTableColumnConfig: columnConfig,
        dataTableSort,
        headers: layerHeaders,
        serverCluster,
        valuesByPeriod,
        periods,
        band,
        bands,
        loadError,
    } = layer

    const { isMultiPeriodThematic, isTimelineThematic } =
        getThematicPeriodDisplay(layer)

    // Period inputs only count for the layers that show them, so other
    // layers don't recompute the memos below when they change
    const periodsDependency = isMultiPeriodThematic ? periods : null
    const valuesByPeriodDependency = isMultiPeriodThematic
        ? valuesByPeriod
        : null
    const externalPeriodDependency = isTimelineThematic ? externalPeriod : null

    const dataWithAggregations = useMemo(() => {
        const { data: rows, errorCode: rowsErrorCode } = buildTableData(
            layerType,
            {
                data,
                dataWithoutCoords,
                serverCluster,
                aggregations,
                isMultiPeriodThematic,
                isTimelineThematic,
                valuesByPeriod,
                externalPeriod,
                periods,
            }
        )

        errorCode.current = rowsErrorCode ?? null
        return rowsErrorCode ? null : rows
        // *Dependency vars proxy their raw counterparts (see above)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        data,
        dataWithoutCoords,
        aggregations,
        serverCluster,
        layerType,
        isMultiPeriodThematic,
        isTimelineThematic,
        valuesByPeriodDependency,
        externalPeriodDependency,
        periodsDependency,
    ])

    const headers = useMemo(() => {
        if (errorCode.current) {
            return null
        }

        const { headers, errorCode: headersErrorCode } = getLayerHeaders(
            layer,
            { data: dataWithAggregations, rawData: data }
        )

        if (headersErrorCode) {
            errorCode.current = headersErrorCode
            return null
        }

        if (!headers?.length) {
            errorCode.current = ERROR_NO_HEADERS
            return null
        }
        return headers
        // *Dependency vars proxy their raw counterparts (see above)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        layerType,
        aggregationType,
        legend,
        styleDataItem,
        labelDataItem,
        countEventsOutsideOrgUnits,
        dataWithAggregations,
        data,
        layerHeaders,
        isMultiPeriodThematic,
        isTimelineThematic,
        periodsDependency,
        band,
        bands,
    ])

    const visibleHeaders = useMemo(
        () =>
            getVisibleHeaders(
                headers,
                columnConfig,
                getFilteredOrSortedKeys({ dataFilters, dataTableSort })
            ) ?? [],
        [headers, columnConfig, dataFilters, dataTableSort]
    )
    // Every row also reads its id, and the color and icon its Legend cell draws
    const cellHeaders = useMemo(() => {
        const visibleKeys = new Set(visibleHeaders.map((h) => h.dataKey))
        return (headers ?? []).filter(
            (h) => visibleKeys.has(h.dataKey) || ROW_CELL_KEYS.has(h.dataKey)
        )
    }, [headers, visibleHeaders])
    const orgUnitHeaders = useMemo(
        () =>
            visibleHeaders.filter((h) =>
                [RENDERER_ORG_UNIT, RENDERER_ORG_UNIT_NAME].includes(h.renderer)
            ),
        [visibleHeaders]
    )

    // Expensive: scans every row once per column
    const deferredDataForOptions = useDeferredValue(dataWithAggregations)
    const columnDistinctValues = useMemo(
        () => getColumnDistinctValues(orgUnitHeaders, deferredDataForOptions),
        [orgUnitHeaders, deferredDataForOptions]
    )

    const orgUnitPathValues = useMemo(
        () =>
            orgUnitHeaders.flatMap(
                (h) => columnDistinctValues?.[h.dataKey]?.values ?? []
            ),
        [orgUnitHeaders, columnDistinctValues]
    )
    const knownOrgUnitNames = useMemo(
        () => buildKnownOrgUnitNames(dataWithAggregations),
        [dataWithAggregations]
    )
    const { idToName: orgUnitIdToName, loading: isLoadingNames } =
        useOrgUnitAncestorNames(orgUnitPathValues, knownOrgUnitNames)
    // Org unit columns show ids until their names arrive, and sort by those names
    const isWaitingForNames =
        isLoadingNames || deferredDataForOptions !== dataWithAggregations

    // An option set column sorts in its options' order once its option set has loaded
    const sortOptionSetId = headers?.find(
        (h) => h.dataKey === sortField
    )?.optionSet
    const { optionSet: sortOptionSet } = useOptionSet(sortOptionSetId)

    const rows = useMemo(() => {
        if (errorCode.current) {
            return null
        }

        const filteredData = filterData(dataWithAggregations, dataFilters)

        // Sort
        const sortHeader = headers.find((h) => h.dataKey === sortField)
        let getRank = null
        if (isLegendColumn(sortHeader)) {
            getRank = getLegendRank(legend?.items)
        } else if (
            sortOptionSet &&
            sortOptionSet.id === sortHeader?.optionSet
        ) {
            getRank = getOptionRank(sortOptionSet.options, sortField)
        }
        filteredData.sort((a, b) =>
            compareRows(a, b, {
                sortField,
                sortDirection,
                orgUnitRenderer: sortHeader?.renderer,
                idToName: orgUnitIdToName,
                getRank,
            })
        )

        return filteredData.map((item) => buildRowCells(item, cellHeaders))
    }, [
        headers,
        cellHeaders,
        dataWithAggregations,
        dataFilters,
        sortField,
        sortDirection,
        orgUnitIdToName,
        legend,
        sortOptionSet,
    ])

    // EE layers and event layers may be loading additional data
    const isLoadingAggregations =
        layerType === EARTH_ENGINE_LAYER &&
        aggregationType?.length &&
        !loadError &&
        (!aggregations || aggregations === EMPTY_AGGREGATIONS)
    const isExtendingEvents =
        layerType === EVENT_LAYER &&
        !layer.isExtended &&
        !!(!serverCluster || layer.forceClientCluster)
    const isLoading =
        isLoadingAggregations || isExtendingEvents || isWaitingForNames
    let loadingReason = null
    if (isLoadingAggregations) {
        loadingReason = i18n.t('Loading Earth Engine data…')
    } else if (isExtendingEvents) {
        loadingReason = i18n.t('Loading additional events…')
    }

    const totalCount = dataWithAggregations?.length ?? 0
    const filteredCount = rows?.length ?? 0

    // Stable objects: the table context and column widths depend on them
    const currentErrorCode = errorCode.current
    const error = useMemo(
        () =>
            loadError
                ? {
                      title: i18n.t('Data table not available'),
                      description: loadError,
                  }
                : getErrorMessage(currentErrorCode, layerType),
        [loadError, currentErrorCode, layerType]
    )
    const noDataMessage = useMemo(
        () => getNoDataMessage(layerType),
        [layerType]
    )

    return {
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
        // Every row before the filters: the filter popovers count their values from them
        filterRows: dataWithAggregations,
    }
}
