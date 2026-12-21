import {
    CLASSIFICATION_EQUAL_COUNTS,
    CLASSIFICATION_EQUAL_INTERVALS,
    CLASSIFICATION_LOGARITHMIC,
    CLASSIFICATION_NATURAL_BREAKS_CLUSTERS,
    CLASSIFICATION_NATURAL_BREAKS_RANGES,
    CLASSIFICATION_PRETTY_BREAKS,
    CLASSIFICATION_STANDARD_DEVIATION,
    RENDERING_STRATEGY_SPLIT_BY_PERIOD,
    RENDERING_STRATEGY_TIMELINE,
} from '../../constants/layers.js'
import { getLegendItemForValue } from '../classify.js'
import {
    defaultClasses,
    defaultColorScale,
    getColorPalette,
} from '../colors.js'
import {
    loadDataItemLegendSet,
    sortLegendItems,
    formatLegendItems,
    getBinsFromLegendItems,
    getColorScaleFromLegendItems,
    getLabelsFromLegendItems,
    getPredefinedLegendItems,
    getAutomaticLegendItems,
    getRenderingLabel,
    parseRange,
    extractLabel,
    isRegularLegendItem,
    buildIsolatedLegendItem,
    legendNamesContainRange,
} from '../legend.js'

describe('sortLegendItems', () => {
    it('sorts items by startValue descending', () => {
        const items = [
            { startValue: 20, endValue: 30 },
            { startValue: 0, endValue: 10 },
            { startValue: 10, endValue: 20 },
        ]
        expect(sortLegendItems(items).map((i) => i.startValue)).toEqual([
            20, 10, 0,
        ])
    })

    it('sorts items with from/to keys descending', () => {
        const items = [
            { from: 5, to: 10 },
            { from: 0, to: 5 },
            { from: 10, to: 15 },
        ]
        expect(sortLegendItems(items).map((i) => i.from)).toEqual([10, 5, 0])
    })

    it('places isIsolated items after regular items, before no-range items', () => {
        const items = [
            { name: 'no range' },
            { startValue: 0, endValue: 10 },
            { startValue: 4, endValue: 8, isIsolated: true },
        ]
        const sorted = sortLegendItems(items)
        expect(sorted[0].isIsolated).toBeUndefined()
        expect(sorted[0].startValue).toBe(0)
        expect(sorted[1].isIsolated).toBe(true)
        expect(sorted[2].name).toBe('no range')
    })

    it('places isUnclassified before isNoData regardless of insertion order', () => {
        const items = [
            { startValue: 0, endValue: 10 },
            { isNoData: true, color: 'grey' },
            { isUnclassified: true, color: 'orange' },
        ]
        const sorted = sortLegendItems(items)
        expect(sorted[0].startValue).toBe(0)
        expect(sorted[1].isUnclassified).toBe(true)
        expect(sorted[2].isNoData).toBe(true)
    })

    it('places items without range keys at the end', () => {
        const items = [
            { startValue: 10, endValue: 20 },
            { name: 'Other', color: 'grey' },
            { startValue: 0, endValue: 10 },
        ]
        const sorted = sortLegendItems(items)
        expect(sorted[0].startValue).toBe(10)
        expect(sorted[1].startValue).toBe(0)
        expect(sorted[2].name).toBe('Other')
    })

    it('does not mutate the original array', () => {
        const items = [
            { startValue: 10, endValue: 20 },
            { startValue: 0, endValue: 10 },
        ]
        const copy = [...items]
        sortLegendItems(items)
        expect(items).toEqual(copy)
    })

    it('sorts by endValue descending when startValues are equal', () => {
        const items = [
            { startValue: 0, endValue: 10 },
            { startValue: 0, endValue: 20 },
            { startValue: 0, endValue: 15 },
        ]
        expect(sortLegendItems(items).map((i) => i.endValue)).toEqual([
            20, 15, 10,
        ])
    })
})

describe('legend utils', () => {
    describe('loadDataItemLegendSet', () => {
        it('returns null when no dataItem provided', async () => {
            const result = await loadDataItemLegendSet(null, {})
            expect(result).toBeNull()
        })

        it('queries engine and returns legendSet for indicator', async () => {
            const dataItem = { dimensionItemType: 'INDICATOR', id: 'abc' }
            const fakeLegendSet = { id: 'ls1', legends: [] }
            const engine = {
                query: jest.fn().mockResolvedValue({
                    dimension: { legendSet: fakeLegendSet },
                }),
            }

            const result = await loadDataItemLegendSet(dataItem, engine)
            expect(engine.query).toHaveBeenCalled()
            expect(result).toBe(fakeLegendSet)
        })
    })

    describe('formatLegendItems / bins / colorScale / labels', () => {
        const items = [
            { startValue: 10, endValue: 19, color: 'red', name: 'A' },
            { startValue: 0, endValue: 9, color: 'blue', name: 'B' },
            { startValue: 20, endValue: 29, color: 'green', name: 'C' },
        ]

        it('formatLegendItems sorts by startValue and formats range', () => {
            const formatted = formatLegendItems(items)
            expect(formatted[0].range).toBe('0 – 9')
            expect(formatted.map((i) => i.color)).toEqual([
                'blue',
                'red',
                'green',
            ])
            expect(formatted.map((i) => i.name)).toEqual(['B', 'A', 'C'])
        })

        it('getBinsFromLegendItems returns start values and last end', () => {
            const bins = getBinsFromLegendItems(items)
            expect(bins).toEqual([0, 10, 20, 29])
        })

        it('getColorScaleFromLegendItems returns sorted colors', () => {
            const colors = getColorScaleFromLegendItems(items)
            expect(colors).toEqual(['blue', 'red', 'green'])
        })

        it('getLabelsFromLegendItems returns sorted names', () => {
            const labels = getLabelsFromLegendItems(items)
            expect(labels).toEqual(['B', 'A', 'C'])
        })
    })

    describe('getPredefinedLegendItems', () => {
        it('returns legends sorted and preserves names as-is', () => {
            const legendSet = {
                legends: [
                    {
                        name: '10 - 20',
                        startValue: 10,
                        endValue: 20,
                        color: 'red',
                    },
                    { name: 'A', startValue: 0, endValue: 9, color: 'blue' },
                ],
            }

            const result = getPredefinedLegendItems(legendSet)
            // sorted by startValue -> first item is startValue 0 (name 'A')
            expect(result[0].name).toBe('A')
            // name equal to range is preserved as-is
            expect(result[1].name).toBe('10 - 20')
        })
    })

    describe('getAutomaticLegendItems', () => {
        it('returns items with colors from default color scale', () => {
            const data = [1, 2, 3, 4, 5]
            const { items } = getAutomaticLegendItems({
                data,
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: defaultClasses,
                colorScale: defaultColorScale,
            })
            expect(items.length).toBeGreaterThan(0)
            // each item should have a color from the provided colorScale
            items.forEach((item, idx) => {
                expect(item.color).toBe(defaultColorScale[idx])
            })
        })

        describe('colors when the legend has another number of classes than colors', () => {
            // Tied values: two classes would both be 0-0, so 4 classes remain
            const manyZeros = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7]
            const getColors = ({ data, method, classes, colorScale }) =>
                getAutomaticLegendItems({
                    data,
                    method,
                    classes,
                    colorScale,
                }).items.map((item) => item.color)

            it('uses the palette for the number of classes left after duplicate classes are dropped', () => {
                expect(
                    getColors({
                        data: manyZeros,
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 5,
                        colorScale: getColorPalette('RdYlGn', 5),
                    })
                ).toEqual(getColorPalette('RdYlGn', 4))
            })

            it('uses the palette for the number of classes when there are more classes than saved colors', () => {
                expect(
                    getColors({
                        data: [0, 10, 20, 30, 40, 50, 60, 70],
                        method: CLASSIFICATION_EQUAL_INTERVALS,
                        classes: 7,
                        colorScale: getColorPalette('YlOrBr', 5),
                    })
                ).toEqual(getColorPalette('YlOrBr', 7))
            })

            it('uses the first and last colors when 2 classes are left, as palettes start at 3 colors', () => {
                const colorScale = getColorPalette('RdYlGn', 5)
                expect(
                    getColors({
                        data: [1, 1, 1, 2],
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 5,
                        colorScale,
                    })
                ).toEqual([colorScale[0], colorScale[4]])
            })

            it('uses the middle color when all values are equal', () => {
                const colorScale = getColorPalette('RdYlGn', 5)
                expect(
                    getColors({
                        data: [5, 5, 5],
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 5,
                        colorScale,
                    })
                ).toEqual([colorScale[2]])
            })

            it('keeps saved colors that match no palette in their order', () => {
                const colorScale = ['#f00', '#0f0', '#00f', '#ff0', '#f0f']
                expect(
                    getColors({
                        data: manyZeros,
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 5,
                        colorScale,
                    })
                ).toEqual(colorScale.slice(0, 4))
            })

            it('finds the palette of saved colors with more colors than some palettes have', () => {
                expect(
                    getColors({
                        data: manyZeros,
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 11,
                        colorScale: getColorPalette('RdYlGn', 11),
                    })
                ).toEqual(getColorPalette('RdYlGn', 6))
            })

            it('uses the lower middle color when all values are equal and the palette has an even number of colors', () => {
                const colorScale = getColorPalette('RdYlGn', 4)
                expect(
                    getColors({
                        data: [5, 5, 5],
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        classes: 4,
                        colorScale,
                    })
                ).toEqual([colorScale[1]])
            })

            it('keeps the isolated class color and colors the other classes from the palette for their number', () => {
                const { items } = getAutomaticLegendItems({
                    data: manyZeros,
                    method: CLASSIFICATION_EQUAL_COUNTS,
                    classes: 5,
                    colorScale: getColorPalette('RdYlGn', 5),
                    legendIsolated: { min: 7, max: 7, color: '#888' },
                })
                expect(items.map((item) => item.color)).toEqual([
                    '#888',
                    ...getColorPalette('RdYlGn', 4),
                ])
            })

            it('returns no classes when no value can be classified', () => {
                const getItems = (method) =>
                    getAutomaticLegendItems({
                        data: [-3, -2, -1],
                        method,
                        classes: 5,
                        colorScale: getColorPalette('YlOrBr', 5),
                    }).items
                expect(getItems(CLASSIFICATION_LOGARITHMIC)).toEqual([])
                expect(getItems('UNKNOWN')).toBeUndefined()
            })

            it('loads a single color saved as text with a classification method, as earlier versions did', () => {
                const { items } = getAutomaticLegendItems({
                    data: [1, 2, 3, 4, 5, 6],
                    method: CLASSIFICATION_EQUAL_INTERVALS,
                    classes: 5,
                    colorScale: '#ff0000',
                })
                expect(items).toHaveLength(5)
            })
        })

        it('returns empty array when no data', () => {
            const { items } = getAutomaticLegendItems({
                data: [],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: defaultClasses,
                colorScale: defaultColorScale,
            })
            expect(items).toEqual([])
        })

        it('returns a valueFormat function alongside items', () => {
            const { items, valueFormat } = getAutomaticLegendItems({
                data: [0, 50, 100],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale: defaultColorScale,
            })
            expect(items.length).toBe(3)
            expect(typeof valueFormat).toBe('function')
        })

        it('does not add decimalPlaces when legendDecimalPlaces is undefined', () => {
            const { items } = getAutomaticLegendItems({
                data: [0, 100],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 4,
                colorScale: defaultColorScale,
            })
            items.forEach((item) => {
                expect(item).not.toHaveProperty('decimalPlaces')
            })
        })

        it('applies legendDecimalPlaces as precision to item boundary values', () => {
            const { items } = getAutomaticLegendItems({
                data: [0, 0.5, 1],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale: defaultColorScale,
                legendDecimalPlaces: 2,
            })
            expect(items[0].endValue).toBe(0.33)
            expect(items[1].startValue).toBe(0.33)
            expect(items[1].endValue).toBe(0.67)
            expect(items[2].startValue).toBe(0.67)
        })

        it('rounds item boundary values to integers when legendDecimalPlaces is 0', () => {
            const { items } = getAutomaticLegendItems({
                data: [0, 0.5, 1],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale: defaultColorScale,
                legendDecimalPlaces: 0,
            })
            items.forEach((item) => {
                expect(Number.isInteger(item.startValue)).toBe(true)
                expect(Number.isInteger(item.endValue)).toBe(true)
            })
        })

        it('prepends isolated item and classifies remaining data when legendIsolated is set', () => {
            const colorScale = ['#f00', '#0f0', '#00f', '#ff0', '#f0f']
            const data = [0, 10, 20, 50, 55, 60, 80, 90, 100]
            const { items } = getAutomaticLegendItems({
                data,
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale,
                legendIsolated: {
                    min: 40,
                    max: 70,
                    color: '#888',
                    name: 'Mid',
                },
            })
            expect(items[0]).toEqual(
                expect.objectContaining({ isIsolated: true, color: '#888' })
            )
            expect(items.slice(1)).toHaveLength(3)
            items
                .slice(1)
                .forEach((item) => expect(item.isIsolated).toBeUndefined())
        })

        it('returns only the isolated item when all data falls within isolated range', () => {
            const { items } = getAutomaticLegendItems({
                data: [45, 50, 55],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale: defaultColorScale,
                legendIsolated: { min: 40, max: 60, color: '#888' },
            })
            expect(items).toHaveLength(1)
            expect(items[0].isIsolated).toBe(true)
        })

        it('returns only the isolated item when data array is empty but legendIsolated is set', () => {
            const { items } = getAutomaticLegendItems({
                data: [],
                method: CLASSIFICATION_EQUAL_INTERVALS,
                classes: 3,
                colorScale: defaultColorScale,
                legendIsolated: {
                    min: 40,
                    max: 60,
                    color: '#888',
                    name: 'Mid',
                },
            })
            expect(items).toHaveLength(1)
            expect(items[0].isIsolated).toBe(true)
        })

        it('puts values equal to the isolated min and max in the isolated class and leaves them out of the other classes', () => {
            const data = [0, 5, 10, 15, 20, 30, 40]
            const { items, valueFormat } = getAutomaticLegendItems({
                data,
                method: CLASSIFICATION_EQUAL_COUNTS,
                classes: 3,
                colorScale: getColorPalette('YlOrBr', 3),
                legendIsolated: { min: 10, max: 20, color: '#888' },
            })
            // Classes from 0, 5, 30 and 40 only
            expect(
                items.map(({ startValue, endValue }) => [startValue, endValue])
            ).toEqual([
                [10, 20],
                [0, 5],
                [5, 40],
                [40, 40],
            ])
            const isolatedValues = data.filter(
                (value) =>
                    getLegendItemForValue({
                        value,
                        valueFormat,
                        method: CLASSIFICATION_EQUAL_COUNTS,
                        legendItems: items,
                        clamp: true,
                    }).isIsolated
            )
            expect(isolatedValues).toEqual([10, 15, 20])
        })
    })

    describe('automatic legend classes by method and data', () => {
        // Sorted values, as layers pass them
        const DATA = {
            spread: [3, 7, 12, 18, 25, 33, 41, 50, 62, 75, 88, 97],
            decimals: [0.12, 0.5, 0.77, 1.3, 2.25, 3.8],
            manyZeros: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7],
            zeroBoundary: [0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            tiedTop: [10, 20, 30, 40, 100, 100, 100, 100, 100, 100, 100, 100],
            crossingZero: [-9, -7, -5, -3, -1, 0, 0, 0, 1, 3, 5, 7, 9],
            negatives: [-50, -40, -25, -10, -5, -2],
            allEqual: [5, 5, 5],
            twoDistinct: [1, 1, 1, 2],
            threeDistinct: [0, 50, 100],
        }
        const METHODS = {
            'Equal intervals': CLASSIFICATION_EQUAL_INTERVALS,
            'Equal counts': CLASSIFICATION_EQUAL_COUNTS,
            'Natural breaks (intervals)': CLASSIFICATION_NATURAL_BREAKS_RANGES,
            'Natural breaks (clusters)': CLASSIFICATION_NATURAL_BREAKS_CLUSTERS,
            'Pretty breaks': CLASSIFICATION_PRETTY_BREAKS,
            Logarithmic: CLASSIFICATION_LOGARITHMIC,
            'Standard deviation': CLASSIFICATION_STANDARD_DEVIATION,
        }

        // Each class as "start to end color (values in the class)", matched as layers do
        const describeClasses = (data, method) => {
            const { items, valueFormat } = getAutomaticLegendItems({
                data,
                method,
                classes: 5,
            })
            const counts = new Map(items.map((item) => [item, 0]))
            let unclassified = 0
            data.forEach((value) => {
                const item = getLegendItemForValue({
                    value,
                    valueFormat,
                    method,
                    legendItems: items,
                    clamp:
                        method !== CLASSIFICATION_LOGARITHMIC &&
                        method !== CLASSIFICATION_STANDARD_DEVIATION,
                })
                if (item) {
                    counts.set(item, counts.get(item) + 1)
                } else {
                    unclassified++
                }
            })
            const classes = items.map(
                (item) =>
                    `${item.startValue} to ${item.endValue} ${
                        item.color
                    } (${counts.get(item)})`
            )
            return unclassified
                ? [...classes, `unclassified (${unclassified})`]
                : classes
        }

        it.each([
            [
                'Equal intervals',
                'spread',
                '3 to 21.8 #ffffd4 (4) | 21.8 to 40.6 #fed98e (2) | 40.6 to 59.4 #fe9929 (2) | 59.4 to 78.2 #d95f0e (2) | 78.2 to 97 #993404 (2)',
            ],
            [
                'Equal intervals',
                'decimals',
                '0.12 to 0.86 #ffffd4 (3) | 0.86 to 1.59 #fed98e (1) | 1.59 to 2.33 #fe9929 (1) | 2.33 to 3.06 #d95f0e (0) | 3.06 to 3.8 #993404 (1)',
            ],
            [
                'Equal intervals',
                'manyZeros',
                '0 to 1.4 #ffffd4 (9) | 1.4 to 2.8 #fed98e (1) | 2.8 to 4.2 #fe9929 (2) | 4.2 to 5.6 #d95f0e (1) | 5.6 to 7 #993404 (2)',
            ],
            [
                'Equal intervals',
                'zeroBoundary',
                '0 to 2 #ffffd4 (7) | 2 to 4 #fed98e (2) | 4 to 6 #fe9929 (2) | 6 to 8 #d95f0e (2) | 8 to 10 #993404 (3)',
            ],
            [
                'Equal intervals',
                'tiedTop',
                '10 to 28 #ffffd4 (2) | 28 to 46 #fed98e (2) | 46 to 64 #fe9929 (0) | 64 to 82 #d95f0e (0) | 82 to 100 #993404 (8)',
            ],
            [
                'Equal intervals',
                'crossingZero',
                '-9 to -5.4 #ffffd4 (2) | -5.4 to -1.8 #fed98e (2) | -1.8 to 1.8 #fe9929 (5) | 1.8 to 5.4 #d95f0e (2) | 5.4 to 9 #993404 (2)',
            ],
            [
                'Equal intervals',
                'negatives',
                '-50 to -40.4 #ffffd4 (1) | -40.4 to -30.8 #fed98e (1) | -30.8 to -21.2 #fe9929 (1) | -21.2 to -11.6 #d95f0e (0) | -11.6 to -2 #993404 (3)',
            ],
            ['Equal intervals', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Equal intervals',
                'twoDistinct',
                '1 to 1.2 #ffffd4 (3) | 1.2 to 1.4 #fed98e (0) | 1.4 to 1.6 #fe9929 (0) | 1.6 to 1.8 #d95f0e (0) | 1.8 to 2 #993404 (1)',
            ],
            [
                'Equal intervals',
                'threeDistinct',
                '0 to 20 #ffffd4 (1) | 20 to 40 #fed98e (0) | 40 to 60 #fe9929 (1) | 60 to 80 #d95f0e (0) | 80 to 100 #993404 (1)',
            ],
            [
                'Equal counts',
                'spread',
                '3 to 12 #ffffd4 (2) | 12 to 33 #fed98e (3) | 33 to 50 #fe9929 (2) | 50 to 88 #d95f0e (3) | 88 to 97 #993404 (2)',
            ],
            [
                'Equal counts',
                'decimals',
                '0.12 to 0.5 #ffffd4 (1) | 0.5 to 0.77 #fed98e (1) | 0.77 to 2.25 #fe9929 (2) | 2.25 to 3.8 #d95f0e (1) | 3.8 to 3.8 #993404 (1)',
            ],
            [
                'Equal counts',
                'manyZeros',
                '0 to 0 #ffffd4 (8) | 0 to 2 #fed98e (1) | 2 to 5 #fe9929 (3) | 5 to 7 #cc4c02 (3)',
            ],
            [
                'Equal counts',
                'zeroBoundary',
                '0 to 0 #ffffd4 (6) | 0 to 1 #fed98e (0) | 1 to 5 #fe9929 (4) | 5 to 8 #d95f0e (3) | 8 to 10 #993404 (3)',
            ],
            [
                'Equal counts',
                'tiedTop',
                '10 to 30 #fff7bc (2) | 30 to 100 #fec44f (2) | 100 to 100 #d95f0e (8)',
            ],
            [
                'Equal counts',
                'crossingZero',
                '-9 to -3 #ffffd4 (3) | -3 to 0 #fed98e (2) | 0 to 1 #fe9929 (3) | 1 to 5 #d95f0e (2) | 5 to 9 #993404 (3)',
            ],
            [
                'Equal counts',
                'negatives',
                '-50 to -40 #ffffd4 (1) | -40 to -25 #fed98e (1) | -25 to -5 #fe9929 (2) | -5 to -2 #d95f0e (1) | -2 to -2 #993404 (1)',
            ],
            ['Equal counts', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Equal counts',
                'twoDistinct',
                '1 to 1 #ffffd4 (3) | 1 to 2 #993404 (1)',
            ],
            [
                'Equal counts',
                'threeDistinct',
                '0 to 50 #fff7bc (1) | 50 to 100 #fec44f (1) | 100 to 100 #d95f0e (1)',
            ],
            [
                'Natural breaks (intervals)',
                'spread',
                '3 to 15 #ffffd4 (3) | 15 to 37 #fed98e (3) | 37 to 56 #fe9929 (2) | 56 to 81.5 #d95f0e (2) | 81.5 to 97 #993404 (2)',
            ],
            [
                'Natural breaks (intervals)',
                'decimals',
                '0.12 to 0.31 #ffffd4 (1) | 0.31 to 1.04 #fed98e (2) | 1.04 to 1.78 #fe9929 (1) | 1.78 to 3.03 #d95f0e (1) | 3.03 to 3.8 #993404 (1)',
            ],
            [
                'Natural breaks (intervals)',
                'manyZeros',
                '0 to 0.5 #ffffd4 (8) | 0.5 to 2.5 #fed98e (2) | 2.5 to 4.5 #fe9929 (2) | 4.5 to 6.5 #d95f0e (2) | 6.5 to 7 #993404 (1)',
            ],
            [
                'Natural breaks (intervals)',
                'zeroBoundary',
                '0 to 1.5 #ffffd4 (7) | 1.5 to 3.5 #fed98e (2) | 3.5 to 5.5 #fe9929 (2) | 5.5 to 7.5 #d95f0e (2) | 7.5 to 10 #993404 (3)',
            ],
            [
                'Natural breaks (intervals)',
                'tiedTop',
                '10 to 15 #ffffd4 (1) | 15 to 25 #fed98e (1) | 25 to 35 #fe9929 (1) | 35 to 70 #d95f0e (1) | 70 to 100 #993404 (8)',
            ],
            [
                'Natural breaks (intervals)',
                'crossingZero',
                '-9 to -6 #ffffd4 (2) | -6 to -2 #fed98e (2) | -2 to 2 #fe9929 (5) | 2 to 6 #d95f0e (2) | 6 to 9 #993404 (2)',
            ],
            [
                'Natural breaks (intervals)',
                'negatives',
                '-50 to -45 #ffffd4 (1) | -45 to -32.5 #fed98e (1) | -32.5 to -17.5 #fe9929 (1) | -17.5 to -7.5 #d95f0e (1) | -7.5 to -2 #993404 (2)',
            ],
            ['Natural breaks (intervals)', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Natural breaks (intervals)',
                'twoDistinct',
                '1 to 1.5 #ffffd4 (3) | 1.5 to 2 #993404 (1)',
            ],
            [
                'Natural breaks (intervals)',
                'threeDistinct',
                '0 to 25 #fff7bc (1) | 25 to 75 #fec44f (1) | 75 to 100 #d95f0e (1)',
            ],
            [
                'Natural breaks (clusters)',
                'spread',
                '3 to 12 #ffffd4 (3) | 18 to 33 #fed98e (3) | 41 to 50 #fe9929 (2) | 62 to 75 #d95f0e (2) | 88 to 97 #993404 (2)',
            ],
            [
                'Natural breaks (clusters)',
                'decimals',
                '0.12 to 0.12 #ffffd4 (1) | 0.5 to 0.77 #fed98e (2) | 1.3 to 1.3 #fe9929 (1) | 2.25 to 2.25 #d95f0e (1) | 3.8 to 3.8 #993404 (1)',
            ],
            [
                'Natural breaks (clusters)',
                'manyZeros',
                '0 to 0 #ffffd4 (8) | 1 to 2 #fed98e (2) | 3 to 4 #fe9929 (2) | 5 to 6 #d95f0e (2) | 7 to 7 #993404 (1)',
            ],
            [
                'Natural breaks (clusters)',
                'zeroBoundary',
                '0 to 1 #ffffd4 (7) | 2 to 3 #fed98e (2) | 4 to 5 #fe9929 (2) | 6 to 7 #d95f0e (2) | 8 to 10 #993404 (3)',
            ],
            [
                'Natural breaks (clusters)',
                'tiedTop',
                '10 to 10 #ffffd4 (1) | 20 to 20 #fed98e (1) | 30 to 30 #fe9929 (1) | 40 to 40 #d95f0e (1) | 100 to 100 #993404 (8)',
            ],
            [
                'Natural breaks (clusters)',
                'crossingZero',
                '-9 to -7 #ffffd4 (2) | -5 to -3 #fed98e (2) | -1 to 1 #fe9929 (5) | 3 to 5 #d95f0e (2) | 7 to 9 #993404 (2)',
            ],
            [
                'Natural breaks (clusters)',
                'negatives',
                '-50 to -50 #ffffd4 (1) | -40 to -40 #fed98e (1) | -25 to -25 #fe9929 (1) | -10 to -10 #d95f0e (1) | -5 to -2 #993404 (2)',
            ],
            ['Natural breaks (clusters)', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Natural breaks (clusters)',
                'twoDistinct',
                '1 to 1 #ffffd4 (3) | 2 to 2 #993404 (1)',
            ],
            [
                'Natural breaks (clusters)',
                'threeDistinct',
                '0 to 0 #fff7bc (1) | 50 to 50 #fec44f (1) | 100 to 100 #d95f0e (1)',
            ],
            [
                'Pretty breaks',
                'spread',
                '3 to 10 #ffffd4 (2) | 10 to 20 #fed98e (2) | 20 to 30 #fe9929 (1) | 30 to 40 #d95f0e (1) | 40 to 97 #993404 (6)',
            ],
            [
                'Pretty breaks',
                'decimals',
                '0.12 to 0.5 #ffffd4 (1) | 0.5 to 1 #fed98e (2) | 1 to 1.5 #fe9929 (1) | 1.5 to 2 #d95f0e (0) | 2 to 3.8 #993404 (2)',
            ],
            [
                'Pretty breaks',
                'manyZeros',
                '0 to 1 #ffffd4 (8) | 1 to 2 #fed98e (1) | 2 to 3 #fe9929 (1) | 3 to 4 #d95f0e (1) | 4 to 7 #993404 (4)',
            ],
            [
                'Pretty breaks',
                'zeroBoundary',
                '0 to 2 #ffffd4 (7) | 2 to 4 #fed98e (2) | 4 to 6 #fe9929 (2) | 6 to 8 #d95f0e (2) | 8 to 10 #993404 (3)',
            ],
            [
                'Pretty breaks',
                'tiedTop',
                '10 to 20 #ffffd4 (1) | 20 to 30 #fed98e (1) | 30 to 40 #fe9929 (1) | 40 to 50 #d95f0e (1) | 50 to 100 #993404 (8)',
            ],
            [
                'Pretty breaks',
                'crossingZero',
                '-9 to -8 #ffffd4 (1) | -8 to -6 #fed98e (1) | -6 to -4 #fe9929 (1) | -4 to -2 #d95f0e (1) | -2 to 9 #993404 (9)',
            ],
            [
                'Pretty breaks',
                'negatives',
                '-50 to -45 #ffffd4 (1) | -45 to -40 #fed98e (0) | -40 to -35 #fe9929 (1) | -35 to -30 #d95f0e (0) | -30 to -2 #993404 (4)',
            ],
            ['Pretty breaks', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Pretty breaks',
                'twoDistinct',
                '1 to 1.2 #ffffd4 (3) | 1.2 to 1.4 #fed98e (0) | 1.4 to 1.6 #fe9929 (0) | 1.6 to 1.8 #d95f0e (0) | 1.8 to 2 #993404 (1)',
            ],
            [
                'Pretty breaks',
                'threeDistinct',
                '0 to 20 #ffffd4 (1) | 20 to 40 #fed98e (0) | 40 to 60 #fe9929 (1) | 60 to 80 #d95f0e (0) | 80 to 100 #993404 (1)',
            ],
            [
                'Logarithmic',
                'spread',
                '3 to 6 #ffffd4 (1) | 6 to 12 #fed98e (1) | 12 to 24.1 #fe9929 (2) | 24.1 to 48.4 #d95f0e (3) | 48.4 to 97 #993404 (5)',
            ],
            [
                'Logarithmic',
                'decimals',
                '0.12 to 0.24 #ffffd4 (1) | 0.24 to 0.48 #fed98e (0) | 0.48 to 0.95 #fe9929 (2) | 0.95 to 1.9 #d95f0e (1) | 1.9 to 3.8 #993404 (2)',
            ],
            [
                'Logarithmic',
                'manyZeros',
                '1 to 1.5 #ffffd4 (1) | 1.5 to 2.2 #fed98e (1) | 2.2 to 3.2 #fe9929 (1) | 3.2 to 4.7 #d95f0e (1) | 4.7 to 7 #993404 (3) | unclassified (8)',
            ],
            [
                'Logarithmic',
                'zeroBoundary',
                '1 to 1.6 #ffffd4 (1) | 1.6 to 2.5 #fed98e (1) | 2.5 to 4 #fe9929 (1) | 4 to 6.3 #d95f0e (3) | 6.3 to 10 #993404 (4) | unclassified (6)',
            ],
            [
                'Logarithmic',
                'tiedTop',
                '10 to 15.8 #ffffd4 (1) | 15.8 to 25.1 #fed98e (1) | 25.1 to 39.8 #fe9929 (1) | 39.8 to 63.1 #d95f0e (1) | 63.1 to 100 #993404 (8)',
            ],
            [
                'Logarithmic',
                'crossingZero',
                '1 to 1.6 #ffffd4 (1) | 1.6 to 2.4 #fed98e (0) | 2.4 to 3.7 #fe9929 (1) | 3.7 to 5.8 #d95f0e (1) | 5.8 to 9 #993404 (2) | unclassified (8)',
            ],
            ['Logarithmic', 'negatives', 'unclassified (6)'],
            ['Logarithmic', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Logarithmic',
                'twoDistinct',
                '1 to 1.15 #ffffd4 (3) | 1.15 to 1.32 #fed98e (0) | 1.32 to 1.52 #fe9929 (0) | 1.52 to 1.74 #d95f0e (0) | 1.74 to 2 #993404 (1)',
            ],
            [
                'Logarithmic',
                'threeDistinct',
                '50 to 57.4 #ffffd4 (1) | 57.4 to 66 #fed98e (0) | 66 to 75.8 #fe9929 (0) | 75.8 to 87.1 #d95f0e (0) | 87.1 to 100 #993404 (1) | unclassified (1)',
            ],
            [
                'Standard deviation',
                'spread',
                '-49.4 to -18.7 #ffffd4 (0) | -18.7 to 11.9 #fed98e (2) | 11.9 to 73.2 #fe9929 (7) | 73.2 to 103.9 #d95f0e (3) | 103.9 to 134.6 #993404 (0)',
            ],
            [
                'Standard deviation',
                'decimals',
                '-2.28 to -1.04 #ffffd4 (0) | -1.04 to 0.21 #fed98e (1) | 0.21 to 2.7 #fe9929 (4) | 2.7 to 3.95 #d95f0e (1) | 3.95 to 5.2 #993404 (0)',
            ],
            [
                'Standard deviation',
                'manyZeros',
                '-5.4 to -3 #ffffd4 (0) | -3 to -0.6 #fed98e (0) | -0.6 to 4.3 #fe9929 (12) | 4.3 to 6.7 #d95f0e (2) | 6.7 to 9.1 #993404 (1)',
            ],
            [
                'Standard deviation',
                'zeroBoundary',
                '-7.1 to -3.6 #ffffd4 (0) | -3.6 to -0.1 #fed98e (0) | -0.1 to 6.9 #fe9929 (12) | 6.9 to 10.4 #d95f0e (4) | 10.4 to 13.9 #993404 (0)',
            ],
            [
                'Standard deviation',
                'tiedTop',
                '-32.8 to 3.1 #ffffd4 (0) | 3.1 to 39.1 #fed98e (3) | 39.1 to 110.9 #fe9929 (9) | 110.9 to 146.9 #d95f0e (0) | 146.9 to 182.8 #993404 (0)',
            ],
            [
                'Standard deviation',
                'crossingZero',
                '-15.1 to -10.1 #ffffd4 (0) | -10.1 to -5 #fed98e (2) | -5 to 5 #fe9929 (8) | 5 to 10.1 #d95f0e (3) | 10.1 to 15.1 #993404 (0)',
            ],
            [
                'Standard deviation',
                'negatives',
                '-76.1 to -58.1 #ffffd4 (0) | -58.1 to -40 #fed98e (1) | -40 to -4 #fe9929 (4) | -4 to 14.1 #d95f0e (1) | 14.1 to 32.1 #993404 (0)',
            ],
            ['Standard deviation', 'allEqual', '5 to 5 #fe9929 (3)'],
            [
                'Standard deviation',
                'twoDistinct',
                '-0.05 to 0.38 #ffffd4 (0) | 0.38 to 0.82 #fed98e (0) | 0.82 to 1.68 #fe9929 (3) | 1.68 to 2.12 #d95f0e (1) | 2.12 to 2.55 #993404 (0)',
            ],
            [
                'Standard deviation',
                'threeDistinct',
                '-72.5 to -31.6 #ffffd4 (0) | -31.6 to 9.2 #fed98e (1) | 9.2 to 90.8 #fe9929 (1) | 90.8 to 131.6 #d95f0e (1) | 131.6 to 172.5 #993404 (0)',
            ],
        ])('%s, %s data', (methodName, dataName, expected) => {
            expect(
                describeClasses(DATA[dataName], METHODS[methodName]).join(' | ')
            ).toEqual(expected)
        })
    })

    describe('legendNamesContainRange', () => {
        it('returns true when most item names contain their numeric range', () => {
            const items = [
                { name: '0 - 10', startValue: 0, endValue: 10 },
                { name: '10 - 20', startValue: 10, endValue: 20 },
                { name: '20 - 30', startValue: 20, endValue: 30 },
            ]
            expect(legendNamesContainRange(items)).toBe(true)
        })

        it('returns false when item names are descriptive labels', () => {
            const items = [
                { name: 'Low', startValue: 0, endValue: 10 },
                { name: 'Medium', startValue: 10, endValue: 20 },
                { name: 'High', startValue: 20, endValue: 30 },
            ]
            expect(legendNamesContainRange(items)).toBe(false)
        })

        it('returns false when the items array is empty', () => {
            expect(legendNamesContainRange([])).toBe(false)
        })

        it('ignores items with non-numeric startValue/endValue', () => {
            const items = [
                { name: 'Other', startValue: Number.NaN, endValue: Number.NaN },
            ]
            expect(legendNamesContainRange(items)).toBe(false)
        })
    })

    describe('isRegularLegendItem', () => {
        it('returns true for a plain legend item', () => {
            expect(
                isRegularLegendItem({
                    startValue: 0,
                    endValue: 10,
                    color: 'red',
                })
            ).toBe(true)
        })

        it('returns false for isNoData item', () => {
            expect(isRegularLegendItem({ isNoData: true })).toBe(false)
        })

        it('returns false for isUnclassified item', () => {
            expect(isRegularLegendItem({ isUnclassified: true })).toBe(false)
        })

        it('returns false for isIsolated item', () => {
            expect(isRegularLegendItem({ isIsolated: true })).toBe(false)
        })
    })

    describe('buildIsolatedLegendItem', () => {
        it('creates an item with isIsolated flag and correct range', () => {
            const item = buildIsolatedLegendItem({
                min: 50,
                max: 100,
                color: '#ff0000',
                name: 'High',
            })
            expect(item).toEqual({
                startValue: 50,
                endValue: 100,
                color: '#ff0000',
                name: 'High',
                isIsolated: true,
            })
        })

        it('omits name property when name is not provided', () => {
            const item = buildIsolatedLegendItem({
                min: 50,
                max: 100,
                color: '#ff0000',
            })
            expect(item).not.toHaveProperty('name')
            expect(item.isIsolated).toBe(true)
        })
    })

    describe('parseRange', () => {
        // --- separator variants (positive numbers) ---
        it('parses en dash (U+2013) with spaces: "100 – 200"', () => {
            expect(parseRange('100 – 200')).toEqual([100, 200])
        })

        it('parses hyphen-minus (U+002D) with spaces: "100 - 200"', () => {
            expect(parseRange('100 - 200')).toEqual([100, 200])
        })

        it('parses em dash (U+2014) with spaces: "100 — 200"', () => {
            expect(parseRange('100 — 200')).toEqual([100, 200])
        })

        it('parses hyphen-minus without spaces: "100-200"', () => {
            expect(parseRange('100-200')).toEqual([100, 200])
        })

        it('parses en dash without spaces: "100–200"', () => {
            expect(parseRange('100–200')).toEqual([100, 200])
        })

        it('parses em dash without spaces: "100—200"', () => {
            expect(parseRange('100—200')).toEqual([100, 200])
        })

        // --- irregular spacing ---
        it('parses multiple spaces on both sides: "100  –  200"', () => {
            expect(parseRange('100  –  200')).toEqual([100, 200])
        })

        it('parses space before only: "100 –200"', () => {
            expect(parseRange('100 –200')).toEqual([100, 200])
        })

        it('parses space after only: "100– 200"', () => {
            expect(parseRange('100– 200')).toEqual([100, 200])
        })

        it('parses multiple spaces before only: "100   –200"', () => {
            expect(parseRange('100   –200')).toEqual([100, 200])
        })

        it('parses multiple spaces after only: "100–   200"', () => {
            expect(parseRange('100–   200')).toEqual([100, 200])
        })

        // --- negative numbers ---
        it('parses both negative, en dash with spaces: "-60 – -40"', () => {
            expect(parseRange('-60 – -40')).toEqual([-60, -40])
        })

        it('parses both negative, en dash without spaces: "-60–-40"', () => {
            expect(parseRange('-60–-40')).toEqual([-60, -40])
        })

        it('parses both negative, hyphen with spaces: "-60 - -40"', () => {
            expect(parseRange('-60 - -40')).toEqual([-60, -40])
        })

        it('parses both negative, double hyphen no spaces: "-60--40"', () => {
            expect(parseRange('-60--40')).toEqual([-60, -40])
        })

        it('parses negative start to positive end, en dash: "-100 – 200"', () => {
            expect(parseRange('-100 – 200')).toEqual([-100, 200])
        })

        it('parses negative start to positive end, no spaces: "-100-200"', () => {
            expect(parseRange('-100-200')).toEqual([-100, 200])
        })

        it('parses positive start to negative end, en dash: "100 – -200"', () => {
            expect(parseRange('100 – -200')).toEqual([100, -200])
        })

        it('parses positive start to negative end, double hyphen: "100--200"', () => {
            expect(parseRange('100--200')).toEqual([100, -200])
        })

        it('parses zero to negative, en dash: "0 – -100"', () => {
            expect(parseRange('0 – -100')).toEqual([0, -100])
        })

        // --- thousand separators and decimals ---
        it('parses space-grouped thousands: "1 000 – 2 000"', () => {
            expect(parseRange('1 000 – 2 000')).toEqual([1000, 2000])
        })

        it('parses comma-grouped thousands: "1,000 – 2,000"', () => {
            expect(parseRange('1,000 – 2,000')).toEqual([1000, 2000])
        })

        it('parses decimal values: "1.5 – 3.75"', () => {
            expect(parseRange('1.5 – 3.75')).toEqual([1.5, 3.75])
        })

        // --- not a range ---
        it('returns [undefined, undefined] for a descriptive label', () => {
            expect(parseRange('Less than 100 000')).toEqual([
                undefined,
                undefined,
            ])
        })

        it('returns [undefined, undefined] for "to" format', () => {
            expect(parseRange('250 000 to 500 000')).toEqual([
                undefined,
                undefined,
            ])
        })

        it('returns [undefined, undefined] for "> x" boundary label', () => {
            expect(parseRange('> 200')).toEqual([undefined, undefined])
        })

        it('returns [undefined, undefined] for "< x" boundary label', () => {
            expect(parseRange('< 100')).toEqual([undefined, undefined])
        })

        it('returns [undefined, undefined] for a plain string', () => {
            expect(parseRange('High')).toEqual([undefined, undefined])
        })

        it('returns [undefined, undefined] for empty string', () => {
            expect(parseRange('')).toEqual([undefined, undefined])
        })

        it('parses labeled name with both-negative range: "Extreme cold stress -60 - -40"', () => {
            expect(parseRange('Extreme cold stress -60 - -40')).toEqual([
                -60, -40,
            ])
        })

        it('parses labeled name with positive range: "Moderate heat stress 26 - 32"', () => {
            expect(parseRange('Moderate heat stress 26 - 32')).toEqual([26, 32])
        })

        it('parses labeled name with mixed range: "Moderate cold stress -13 - 0"', () => {
            expect(parseRange('Moderate cold stress -13 - 0')).toEqual([-13, 0])
        })

        it('parses labeled name with single-digit start: "Slight cold stress 0 - 9"', () => {
            expect(parseRange('Slight cold stress 0 - 9')).toEqual([0, 9])
        })

        it('parses labeled name where label prefix ends with the start value: "Category 1 - 10"', () => {
            expect(parseRange('Category 1 - 10')).toEqual([1, 10])
        })
    })

    describe('extractLabel', () => {
        it('returns label prefix for a heatstress both-negative name', () => {
            expect(
                extractLabel('Extreme cold stress -60 - -40', -60, -40)
            ).toBe('Extreme cold stress')
        })

        it('returns label prefix for a heatstress positive name', () => {
            expect(extractLabel('Moderate heat stress 26 - 32', 26, 32)).toBe(
                'Moderate heat stress'
            )
        })

        it('returns label prefix for a mixed-sign name', () => {
            expect(extractLabel('Moderate cold stress -13 - 0', -13, 0)).toBe(
                'Moderate cold stress'
            )
        })

        it('returns name unchanged for a pure-range name (no label prefix)', () => {
            expect(extractLabel('100 – 200', 100, 200)).toBe('100 – 200')
        })

        it('returns name unchanged for a hyphen-separated pure-range name', () => {
            expect(extractLabel('140 - 160', 140, 160)).toBe('140 - 160')
        })

        it('returns name unchanged when values do not match', () => {
            expect(
                extractLabel('Extreme cold stress -60 - -40', -50, -30)
            ).toBe('Extreme cold stress -60 - -40')
        })

        it('returns name unchanged when no range separator is present', () => {
            expect(extractLabel('High', 100, 200)).toBe('High')
        })

        it('strips label-ending start value - known limitation', () => {
            expect(extractLabel('Low 0 - 33', 0, 33)).toBe('Low')
        })
    })

    describe('getRenderingLabel', () => {
        it('returns label for split strategy', () => {
            const label = getRenderingLabel(RENDERING_STRATEGY_SPLIT_BY_PERIOD)
            expect(label).toMatch(/Split/)
            expect(label.startsWith(' • ')).toBe(true)
        })

        it('returns label for timeline strategy', () => {
            const label = getRenderingLabel(RENDERING_STRATEGY_TIMELINE)
            expect(label).toMatch(/Timeline/)
            expect(label.startsWith(' • ')).toBe(true)
        })

        it('returns null when unknown', () => {
            expect(getRenderingLabel('unknown')).toBeNull()
        })
    })
})
