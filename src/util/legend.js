import {
    DIMENSION_TYPE_INDICATOR,
    DIMENSION_TYPE_DATA_ELEMENT,
    DIMENSION_TYPE_DATA_SET,
} from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { sortBy, pick } from 'lodash/fp'
import {
    CLASSIFICATION_EQUAL_INTERVALS,
    RENDERING_STRATEGY_TIMELINE,
    RENDERING_STRATEGY_SPLIT_BY_PERIOD,
} from '../constants/layers.js'
import { getLegendItems } from '../util/classify.js'
import { defaultClasses, defaultColorScale } from '../util/colors.js'
import {
    formatCompact,
    formatRangeWithSeparator,
    formatWithSeparator,
    getCompactScale,
    MAX_LEGEND_VALUE_LENGTH,
    parseWithSeparator,
    resolveScale,
} from './numbers.js'

const INDICATOR_QUERY = {
    dimension: {
        resource: 'indicators',
        id: ({ id }) => id,
        params: {
            fields: 'legendSet[id,displayName~rename(name)]',
        },
    },
}

const DATA_ELEMENT_QUERY = {
    dimension: {
        resource: 'dataElements',
        id: ({ id }) => id,
        params: {
            fields: 'legendSet[id,displayName~rename(name)]',
        },
    },
}

const DATA_SET_QUERY = {
    dimension: {
        resource: 'dataSets',
        id: ({ id }) => id,
        params: {
            fields: 'legendSet[id,displayName~rename(name)]',
        },
    },
}

const getRange = (item) => {
    if ('from' in item) {
        return { start: item.from, end: item.to }
    }
    if ('startValue' in item) {
        return { start: item.startValue, end: item.endValue }
    }
    return null
}

export const hasLegendRange = (item) => getRange(item) !== null

export const sortLegendItems = (items) =>
    [...items].sort((a, b) => {
        const aRange = getRange(a)
        const bRange = getRange(b)

        if (!aRange && !bRange) {
            if (a.isNoData && !b.isNoData) {
                return 1
            }
            if (!a.isNoData && b.isNoData) {
                return -1
            }
            return 0
        }
        if (!aRange) {
            return 1
        }
        if (!bRange) {
            return -1
        }

        if (a.isIsolated && !b.isIsolated) {
            return 1
        }
        if (!a.isIsolated && b.isIsolated) {
            return -1
        }

        return bRange.start === aRange.start
            ? bRange.end - aRange.end
            : bRange.start - aRange.start
    })

const RANGE_SEPARATOR = /(?<=\d)\s*[-–—]\s*(?=[-\d])/
const TRAILING_NUMBER = /-?\d[\d,.\s]*$/

const splitRange = (str) => {
    const parts = String(str).split(RANGE_SEPARATOR)
    if (parts.length !== 2) {
        return null
    }
    const firstMatch = TRAILING_NUMBER.exec(parts[0])
    return firstMatch ? { parts, firstMatch } : null
}

export const parseRange = (str) => {
    const split = splitRange(str)
    if (!split) {
        return [undefined, undefined]
    }
    return [
        parseWithSeparator(split.firstMatch[0]),
        parseWithSeparator(split.parts[1]),
    ]
}

// Strips the embedded numeric range from a labeled name, e.g. "Extreme cold stress -60 - -40" -> "Extreme cold stress".
// Returns the original name when no range is found or values don't match.
export const extractLabel = (name, startValue, endValue) => {
    const split = splitRange(name)
    if (!split) {
        return name
    }
    const parsedStart = parseWithSeparator(split.firstMatch[0])
    const parsedEnd = parseWithSeparator(split.parts[1])
    if (
        typeof parsedStart !== 'number' ||
        Number.isNaN(parsedStart) ||
        typeof parsedEnd !== 'number' ||
        Number.isNaN(parsedEnd) ||
        Math.abs(parsedStart - startValue) >= 1e-9 ||
        Math.abs(parsedEnd - endValue) >= 1e-9
    ) {
        return name
    }
    const label = split.parts[0].replace(TRAILING_NUMBER, '').trim()
    return label || name
}

export const loadDataItemLegendSet = async (dataItem, engine) => {
    if (!dataItem) {
        return null
    }

    let result = null
    switch (dataItem.dimensionItemType) {
        case DIMENSION_TYPE_INDICATOR:
            result = await engine.query(INDICATOR_QUERY, {
                variables: { id: dataItem.id },
            })
            break
        case DIMENSION_TYPE_DATA_ELEMENT:
            result = await engine.query(DATA_ELEMENT_QUERY, {
                variables: { id: dataItem.id },
            })
            break
        case DIMENSION_TYPE_DATA_SET:
            result = await engine.query(DATA_SET_QUERY, {
                variables: { id: dataItem.id },
            })
            break
        default:
            return null
    }

    return result.dimension.legendSet
}

export const formatLegendItems = (legendItems) => {
    const sortedItems = sortBy('startValue', legendItems)
    return sortedItems.map((item) => ({
        color: item.color,
        name: item.name,
        range: item.startValue + ' – ' + item.endValue,
    }))
}

export const getBinsFromLegendItems = (legendItems) => {
    const sortedItems = sortBy('startValue', legendItems)
    const lastItem = sortedItems[sortedItems.length - 1]
    const bins = sortedItems.map((item) => item.startValue)

    bins.push(lastItem.endValue)
    return bins
}

export const getColorScaleFromLegendItems = (legendItems) => {
    const sortedItems = sortBy('startValue', legendItems)
    return sortedItems.map((item) => item.color)
}

export const getLabelsFromLegendItems = (legendItems) => {
    const sortedItems = sortBy('startValue', legendItems)
    return sortedItems.map((item) => item.name)
}

// Returns a legend created from a pre-defined legend set
export const isRegularLegendItem = (item) =>
    !item.isNoData && !item.isUnclassified && !item.isIsolated

export const getPredefinedLegendItems = (legendSet) => {
    const pickSome = pick(['name', 'startValue', 'endValue', 'color'])

    return sortBy('startValue', legendSet.legends).map(pickSome)
}

export const buildIsolatedLegendItem = ({ min, max, color, name }) => ({
    startValue: min,
    endValue: max,
    color,
    isIsolated: true,
    ...(name && { name }),
})

export const getAutomaticLegendItems = ({
    data, // data must be sorted ascending — getLegendItems treats values[0] as min and values[last] as max
    method = CLASSIFICATION_EQUAL_INTERVALS,
    classes = defaultClasses,
    colorScale = defaultColorScale,
    legendDecimalPlaces,
    legendIsolated,
}) => {
    if (data.length === 0 && !legendIsolated) {
        return { items: [] }
    }

    let isolatedItem = null
    let dataToClassify = data

    if (legendIsolated) {
        const { min: isolatedMin, max: isolatedMax } = legendIsolated
        dataToClassify = data.filter((v) => v < isolatedMin || v > isolatedMax)
        isolatedItem = buildIsolatedLegendItem(legendIsolated)

        if (dataToClassify.length === 0) {
            return { items: [isolatedItem] }
        }
    }

    const classification = getLegendItems(dataToClassify, method, {
        numClasses: classes,
        precision: legendDecimalPlaces,
    })
    const classifiedItems = classification.items?.map((item, i) => ({
        ...item,
        color: colorScale[i],
    }))

    return {
        items: isolatedItem
            ? [isolatedItem, ...classifiedItems]
            : classifiedItems,
        valueFormat: classification.valueFormat,
    }
}

export const getRenderingLabel = (strategy) => {
    const map = {
        [RENDERING_STRATEGY_SPLIT_BY_PERIOD]: i18n.t('Split'),
        [RENDERING_STRATEGY_TIMELINE]: i18n.t('Timeline'),
    }
    return map[strategy] ? ' • ' + map[strategy] : null
}

const normalize = (str) => String(str).replaceAll(/[\s,]/g, '')

const nameContainsValue = (name, val) => {
    const normalizedName = normalize(name)
    const normalizedVal = normalize(val)
    return new RegExp(String.raw`(?<![\d.])${normalizedVal}(?![\d.])`).test(
        normalizedName
    )
}

const rangeInName = (name, startValue, endValue) =>
    (String(startValue) !== '' && nameContainsValue(name, startValue)) ||
    (String(endValue) !== '' && nameContainsValue(name, endValue))

export const legendNamesContainRange = (items) => {
    const numericItems = items.filter(
        ({ startValue, endValue }) =>
            !Number.isNaN(startValue) && !Number.isNaN(endValue)
    )

    if (!numericItems.length) {
        return false
    }

    const itemsWithRange = numericItems.filter(
        ({ name = '', startValue, endValue }) =>
            rangeInName(name, startValue, endValue)
    )

    return itemsWithRange.length / numericItems.length >= 0.5
}

const withStartEndValues = (item) => {
    if ('startValue' in item) {
        return item
    }
    if (Number.isFinite(item.from) && Number.isFinite(item.to)) {
        return { ...item, startValue: item.from, endValue: item.to }
    }
    if (Number.isFinite(item.from)) {
        // Open-end high (e.g. "> max" from Earth Engine) - no endValue
        return { ...item, startValue: item.from }
    }
    if (Number.isFinite(item.to)) {
        // Open-end low (e.g. "< min" from Earth Engine) - no startValue
        return { ...item, endValue: item.to }
    }
    return item
}

const withLabelAsName = (item) => {
    if (
        !item.isIsolated &&
        item.name &&
        item.startValue !== undefined &&
        item.endValue !== undefined
    ) {
        const label = extractLabel(item.name, item.startValue, item.endValue)
        if (label !== item.name) {
            return { ...item, name: label }
        }
    }
    return item
}

// A legend's classes as the layer card lists them
export const getLegendCardItems = (items) =>
    sortLegendItems(items).map(withStartEndValues).map(withLabelAsName)

const countDecimals = (value) => {
    const dot = String(value).indexOf('.')
    return dot === -1 ? 0 : String(value).length - dot - 1
}

// Infer decimal places from the data when not explicitly provided.
// Returns undefined for all-integer data so compact formatting can apply its own default.
const inferDecimalPlaces = (rangeItems) => {
    if (rangeItems.length === 0) {
        return undefined
    }
    const max = Math.max(
        ...rangeItems.flatMap(({ startValue, endValue }) =>
            endValue === undefined
                ? [countDecimals(startValue)]
                : [countDecimals(startValue), countDecimals(endValue)]
        )
    )
    return max > 0 ? max : undefined
}

// Whether the layer card shows a class's range: not when the class names already hold the ranges.
// Isolated items are checked individually as they may differ from the rest.
export const getShowRange = (cardItems) => {
    const showRange =
        cardItems.length > 0 && !legendNamesContainRange(cardItems)
    return (item) =>
        item.isIsolated
            ? !legendNamesContainRange([item])
            : !item.name || showRange
}

const getBounds = (rangeItems) =>
    rangeItems.flatMap(({ startValue, endValue }) =>
        [startValue, endValue].filter((value) => value !== undefined)
    )

// If scientific notation is needed for any non-extreme value, force it for
// all values so the legend stays visually consistent. When it only appears at
// the global max/min (fake-infinity placeholders), per-value SI notation is
// kept and the mixing at those boundary rows is accepted.
const needsScientific = (bounds) => {
    const max = Math.max(...bounds)
    const min = Math.min(...bounds)
    return bounds.some(
        (value) =>
            value !== max &&
            value !== min &&
            getCompactScale([value])?.scientific
    )
}

// How the layer card writes a legend's bounds: its decimal places, and whether it
// shortens them (1.2M, 4.5k) or writes them all in scientific notation
export const getLegendNumberFormat = (
    cardItems,
    { decimalPlaces, separator }
) => {
    const showRange = getShowRange(cardItems)
    // Include open-end items (one bound only) for decimal/compact inference
    const rangeItems = cardItems.filter(
        (item) => item.startValue !== undefined || item.endValue !== undefined
    )
    const effectiveDecimalPlaces =
        decimalPlaces ?? inferDecimalPlaces(rangeItems)
    const bounds = getBounds(rangeItems)
    // Named ranges make the row tight — prefer compact even if values aren't long individually.
    const hasNamedRanges = rangeItems
        .filter((item) => !item.isIsolated)
        .some((item) => showRange(item) && item.name)
    // Compact (1.2M, 4.5k…): only when a scale applies and space is tight or a value overflows.
    const useCompact =
        getCompactScale(bounds) !== null &&
        (hasNamedRanges ||
            bounds.some(
                (value) =>
                    formatWithSeparator(value, separator, {
                        precision: effectiveDecimalPlaces,
                    }).length > MAX_LEGEND_VALUE_LENGTH
            ))
    return {
        decimalPlaces: effectiveDecimalPlaces,
        useCompact,
        forceScientific: useCompact && needsScientific(bounds),
    }
}

// A class's Legend and Range text in the data table, with the layer card's decimal places.
// Legend names a class without a name by its range, shortened where the layer card shortens it.
export const getLegendTextFormatter = (items, { decimalPlaces, separator }) => {
    const format = getLegendNumberFormat(getLegendCardItems(items), {
        decimalPlaces,
        separator,
    })
    const formatBound = (value) =>
        formatCompact(
            value,
            resolveScale(value, format.useCompact, format.forceScientific),
            { decimalPlaces: format.decimalPlaces, separator }
        )
    return (item) => {
        if (!('startValue' in item)) {
            return { legend: item.name }
        }
        const range = formatRangeWithSeparator(item, separator, {
            precision: format.decimalPlaces,
        })
        const shortenedRange = `${formatBound(item.startValue)} – ${formatBound(
            item.endValue
        )}`
        return { legend: item.name || shortenedRange, range }
    }
}
