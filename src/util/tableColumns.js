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

export const getVisibleHeaders = (headers, columnConfig) => {
    if (!headers) {
        return headers
    }

    const visibleKeys =
        columnConfig?.visibleKeys ?? getDefaultVisibleKeys(headers)

    return getOrderedHeaders(headers, columnConfig).filter((h) =>
        visibleKeys.includes(h.dataKey)
    )
}

// The shown columns, in their order, as the columns modal lists them
export const getSelectedColumnKeys = (headers, columnConfig) =>
    getVisibleHeaders(headers, columnConfig).map((h) => h.dataKey)

// Hidden columns keep their place after the shown ones; the default
// selection is stored as no settings, so new default columns appear
export const getColumnConfig = (headers, selectedKeys) => {
    const defaultKeys = getDefaultVisibleKeys(headers)
    const isDefault =
        selectedKeys.length === defaultKeys.length &&
        selectedKeys.every((key, index) => key === defaultKeys[index])

    if (isDefault) {
        return undefined
    }

    const selected = new Set(selectedKeys)
    return {
        visibleKeys: selectedKeys,
        orderedKeys: [
            ...selectedKeys,
            ...headers
                .map((h) => h.dataKey)
                .filter((key) => !selected.has(key)),
        ],
    }
}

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
