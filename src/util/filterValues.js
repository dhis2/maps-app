import i18n from '@dhis2/d2-i18n'
import {
    ICON_UNCLASSIFIED,
    RENDERER_ICON,
    SENTINEL_NO_VALUE,
    SORT_ASCENDING,
    TYPE_NUMBER,
} from '../constants/dataTable.js'
import {
    filterData,
    getConditionTest,
    hasCondition,
    isListOperator,
    normalizeText,
    getShownValueFn,
    prepareColumnFilter,
    toFilterKey,
} from './filter.js'
import {
    compareFieldValues,
    compareLegendRanks,
    compareRangeValues,
    getLegendCardRank,
    getLegendRank,
    getOptionRank,
    isLegendColumn,
} from './tableSort.js'

// The list of values in a column's filter popover: what it lists, the rows it keeps,
// and the filter it applies

const LEGEND = 'legend'
const RANGE = 'range'

// Ascending, as each kind of value reads: names and text alphabetically, numbers and ranges by value
const compareDefault = (header, byLabel) => (a, b) => {
    if (byLabel) {
        return a.label.localeCompare(b.label)
    }
    if (header.dataKey === RANGE) {
        return compareRangeValues(a.value, b.value, SORT_ASCENDING)
    }
    if (header.type === TYPE_NUMBER) {
        return Number(a.value) - Number(b.value)
    }
    return String(a.value).localeCompare(String(b.value))
}

// The column the table is sorted by lists its values in the rows' order
const compareAsTable = (header, { sortDirection, idToName }, isRanked) => {
    if (isRanked) {
        return (a, b) =>
            compareLegendRanks(a.legendRank, b.legendRank, sortDirection)
    }
    return (a, b) =>
        compareFieldValues(a.value, b.value, {
            sortField: header.dataKey,
            sortDirection,
            orgUnitRenderer: header.renderer,
            idToName,
        })
}

const toCardPlace = (rank) => rank ?? Number.MAX_SAFE_INTEGER

// Values outside the legend or option set come after it, in the default order
const compareByLegend = (compare) => (a, b) =>
    toCardPlace(a.legendRank) - toCardPlace(b.legendRank) || compare(a, b)

const getCompare = (header, { byLabel, sorting, isRanked }) => {
    if (sorting?.sortField === header.dataKey) {
        return compareAsTable(header, sorting, isRanked)
    }
    const compare = compareDefault(header, byLabel)
    return isRanked ? compareByLegend(compare) : compare
}

export const isNoValueEntry = (entry) => entry.key === SENTINEL_NO_VALUE

// An icon by its file name, without its extension; the unclassified dot by its class
export const getIconLabel = (value, unclassifiedName) =>
    value === ICON_UNCLASSIFIED
        ? unclassifiedName
        : String(value)
              .split('/')
              .pop()
              .replace(/\.[^.]+$/, '')

const compareEntries = (header, options) => {
    const compare = getCompare(header, options)
    return (a, b) => {
        if (isNoValueEntry(a)) {
            return -1
        }
        if (isNoValueEntry(b)) {
            return 1
        }
        return compare(a, b)
    }
}

// A value takes its row's place in the legend or option set; Legend also shows its class
// icon or color, Icon the color of the unclassified facilities' dot
const getLegendFields = (row, header, getRank) =>
    getRank && {
        legendRank: getRank(row),
        ...(header.dataKey === LEGEND && {
            iconUrl: row.iconUrl,
            color: row.color,
        }),
        ...(header.renderer === RENDERER_ICON && { color: row.color }),
    }

// A legend column lists its values as the table sorts them when sorted by it, else as the layer card does;
// an option set column in its options' order
const getListRank = (header, sorting, { legendItems, options }) => {
    if (options) {
        return getOptionRank(options, header.dataKey)
    }
    if (!isLegendColumn(header)) {
        return null
    }
    return sorting?.sortField === header.dataKey
        ? getLegendRank(legendItems)
        : getLegendCardRank(legendItems)
}

// Each value of a column with its label and row count, "No value" first when rows have none
export const countColumnValues = (
    rows,
    { header, getLabel, byLabel, sorting, legendItems, options }
) => {
    const getRank = getListRank(header, sorting, { legendItems, options })
    const toShownValue = getShownValueFn(header.decimals)
    const byKey = new Map()
    for (const row of rows) {
        const value = toShownValue(row[header.dataKey])
        const key = toFilterKey(value)
        const entry = byKey.get(key)
        if (entry) {
            entry.count++
        } else if (key === SENTINEL_NO_VALUE) {
            byKey.set(key, { key, label: '', count: 1 })
        } else {
            byKey.set(key, {
                key,
                value,
                label: getLabel(value, row),
                count: 1,
                ...getLegendFields(row, header, getRank),
            })
        }
    }
    return [...byKey.values()].sort(
        compareEntries(header, { byLabel, sorting, isRanked: !!getRank })
    )
}

// The rows the other columns' filters keep, which the list counts
export const getRowsForColumn = (rows, filters, dataKey) => {
    const otherFilters = { ...filters }
    delete otherFilters[dataKey]
    return filterData(rows, otherFilters)
}

// The column's values found only in rows the other filters leave out; picked ones stay listed
export const countValuesHiddenByOtherFilters = (
    allValues,
    values,
    picked = []
) => {
    const listedKeys = new Set([...values.map(({ key }) => key), ...picked])
    return allValues.filter(
        (entry) => !isNoValueEntry(entry) && !listedKeys.has(entry.key)
    ).length
}

// The values to list, then the picked values no row has any more, labelled as their cells were
export const getListedValues = (values, picked, { allValues, getLabel }) => {
    const counted = new Set(values.map(({ key }) => key))
    const allByKey = new Map(allValues.map((entry) => [entry.key, entry]))
    const gone = picked
        .filter((key) => !counted.has(key))
        .map((key) => ({
            ...(allByKey.get(key) ?? {
                key,
                value: key,
                label: getLabel(key, {}),
            }),
            count: 0,
            isGone: true,
        }))
    return [...values, ...gone]
}

// "No value" stays on top, then the given picked values, then the others, each in their listed order
export const listPickedFirst = (listed, picked) => {
    const pickedKeys = new Set(picked)
    const values = listed.filter((entry) => !isNoValueEntry(entry))
    return [
        ...listed.filter(isNoValueEntry),
        ...values.filter(({ key }) => pickedKeys.has(key)),
        ...values.filter(({ key }) => !pickedKeys.has(key)),
    ]
}

const getEntryLabel = (entry) =>
    isNoValueEntry(entry) ? i18n.t('No value') : entry.label

// The listed values whose label holds the search text, without case or accents
export const searchValues = (listed, searchText) => {
    const query = normalizeText(searchText)
    if (!query) {
        return listed
    }
    return listed.filter((entry) =>
        normalizeText(getEntryLabel(entry)).includes(query)
    )
}

// The rows the filter keeps among those the other filters keep, or all of them with no filter
export const countKeptRows = (values, filter) => {
    const test = filter ? prepareColumnFilter(filter) : null
    return values.reduce(
        (sum, entry) => (!test || test(entry.value) ? sum + entry.count : sum),
        0
    )
}

// The draft's condition on a listed value: on its label where cells show a name
const getEntryTest = (draft, matchOnLabel) => {
    const test = getConditionTest(draft)
    return (entry) => test(matchOnLabel ? entry.label : entry.value)
}

// The filter Apply stores: only what its operator uses, and a condition on names
// stored as the values it leaves out, so the map needs no names
export const toAppliedFilter = (draft, { matchOnLabel, allValues }) => {
    const { type, operator, value, value2, values, decimals } = draft
    const rounding = decimals === undefined ? {} : { decimals }
    if (isListOperator(operator)) {
        return { type, operator, values, ...rounding }
    }
    if (!hasCondition(draft)) {
        return { type, operator, ...rounding }
    }
    const filter = { type, operator, value, value2, ...rounding }
    if (!matchOnLabel) {
        return filter
    }
    const test = getEntryTest(draft, true)
    return {
        ...filter,
        excludedByCondition: allValues
            .filter((entry) => !isNoValueEntry(entry) && !test(entry))
            .map(({ key }) => key),
    }
}
