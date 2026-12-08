import { SENTINEL_NO_VALUE, TYPE_NUMBER } from '../constants/dataTable.js'

export const getDefaultVisibleKeys = (headers) =>
    headers.filter((h) => !h.defaultHidden).map((h) => h.dataKey)

export const getOrderedHeaders = (headers, config) => {
    if (!headers) {
        return headers
    }

    const { orderedKeys } = config ?? {}

    let result = headers
    if (orderedKeys) {
        const orderIndex = new Map(orderedKeys.map((key, i) => [key, i]))
        const getOrderIndex = (dataKey) =>
            orderIndex.get(dataKey) ?? orderedKeys.length
        result = [...headers].sort(
            (a, b) => getOrderIndex(a.dataKey) - getOrderIndex(b.dataKey)
        )
    }

    return result
}

// The layer's default columns, plus the ones the user ticked, filters or
// sorts by, minus the ones the user unticked
export const getVisibleHeaders = (
    headers,
    columnConfig,
    filteredOrSortedKeys = []
) => {
    if (!headers) {
        return headers
    }

    const hidden = new Set(columnConfig?.hiddenKeys ?? [])
    const shown = new Set([
        ...(columnConfig?.shownKeys ?? []),
        ...filteredOrSortedKeys,
    ])
    const visible = getOrderedHeaders(headers, columnConfig).filter(
        ({ dataKey, defaultHidden }) =>
            !hidden.has(dataKey) && (!defaultHidden || shown.has(dataKey))
    )

    // An edit can remove every column the user chose
    return visible.length
        ? visible
        : headers.filter(({ defaultHidden }) => !defaultHidden)
}

// The shown columns, in their order, as the columns modal lists them
export const getSelectedColumnKeys = (
    headers,
    columnConfig,
    filteredOrSortedKeys
) =>
    getVisibleHeaders(headers, columnConfig, filteredOrSortedKeys).map(
        (h) => h.dataKey
    )

// The user's changes to the default columns, so the columns a layer edit adds
// or removes follow the layer; the order is kept only when the user changed it
export const getColumnConfig = (headers, selectedKeys) => {
    const defaultKeys = getDefaultVisibleKeys(headers)
    const defaults = new Set(defaultKeys)
    const selected = new Set(selectedKeys)
    const shownKeys = selectedKeys.filter((key) => !defaults.has(key))
    const hiddenKeys = defaultKeys.filter((key) => !selected.has(key))
    const isLayerOrder = headers
        .map((h) => h.dataKey)
        .filter((key) => selected.has(key))
        .every((key, index) => key === selectedKeys[index])

    if (!shownKeys.length && !hiddenKeys.length && isLayerOrder) {
        return undefined
    }

    return {
        shownKeys,
        hiddenKeys,
        ...(!isLayerOrder && { orderedKeys: selectedKeys }),
    }
}

// Filtered and sorted columns stay shown when a layer edit would hide them
export const getFilteredOrSortedKeys = ({ dataFilters, dataTableSort }) => [
    ...Object.keys(dataFilters ?? {}),
    ...(dataTableSort?.sortField ? [dataTableSort.sortField] : []),
]

// Expensive: scans every row once per column
export const getColumnDistinctValues = (headers, data) => {
    if (!headers?.length || !data?.length) {
        return null
    }

    const result = {}
    headers.forEach(({ dataKey, type }) => {
        const seen = new Set()
        for (const item of data) {
            const val = item[dataKey]
            seen.add(
                val === undefined || val === null || val === SENTINEL_NO_VALUE
                    ? SENTINEL_NO_VALUE
                    : String(val)
            )
        }

        if (seen.size > 0) {
            result[dataKey] = { values: Array.from(seen), type }
        }
    })

    return result
}

export const buildRowCells = (item, headers) =>
    headers.map(({ dataKey, roundFn, type }) => {
        const value = roundFn ? roundFn(item[dataKey]) : item[dataKey]
        return {
            dataKey,
            value:
                type === TYPE_NUMBER && Number.isNaN(Number(value))
                    ? null
                    : value,
            align: type === TYPE_NUMBER ? 'right' : 'left',
            itemId: item.id,
        }
    })
