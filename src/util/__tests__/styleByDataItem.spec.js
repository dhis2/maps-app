import { EVENT_COLOR, EVENT_RADIUS } from '../../constants/layers.js'
import {
    numberValueTypes,
    booleanValueTypes,
} from '../../constants/valueTypes.js'
import { addLegendProperties, styleByDataItem } from '../styleByDataItem.js'

jest.mock('@dhis2/d2-i18n', () => ({
    t: jest.fn((str) => str),
    addResources: jest.fn(),
    addResourceBundle: jest.fn(),
}))

const STYLE_DATA_ITEM_ID = 'styleDataItemId'
const STYLE_DATA_ITEM_NAME = 'styleDataItemName'
const OPTION_SET_ID = 'optionSetId'
const OPTION_SET_NAME = 'optionSetName'
const LEGEND_SET_ID = 'legendSetId'
const LEGEND_SET_NAME = 'legendSetName'
const LEGEND_ITEM_EVENT = 'Event'
const NOTSET_VALUE = 'Not set'
const SOME_VALUE = 'some value'

describe('styleByDataItem', () => {
    let mockEngine

    beforeEach(() => {
        mockEngine = {
            query: jest.fn((query, extra) => {
                if (extra.variables?.id === STYLE_DATA_ITEM_ID) {
                    return Promise.resolve({
                        dataElement: { name: STYLE_DATA_ITEM_NAME },
                    })
                }
                if (extra.variables?.id === LEGEND_SET_ID) {
                    return Promise.resolve({
                        legendSet: {
                            id: LEGEND_SET_ID,
                            name: LEGEND_SET_NAME,
                            legends: [
                                {
                                    startValue: 2,
                                    endValue: 3,
                                    color: 'red',
                                    id: 'id_high',
                                    name: 'High',
                                },
                                {
                                    startValue: 1,
                                    endValue: 2,
                                    color: 'yellow',
                                    id: 'id_medium',
                                    name: 'Medium',
                                },
                                {
                                    startValue: 0,
                                    endValue: 1,
                                    color: 'green',
                                    id: 'id_low',
                                    name: 'Low',
                                },
                            ],
                        },
                    })
                }
                if (extra.variables?.id === OPTION_SET_ID) {
                    return Promise.resolve({
                        optionSet: {
                            name: OPTION_SET_NAME,
                            options: [
                                {
                                    id: '1',
                                    name: 'Option 1',
                                    style: { color: 'green' },
                                },
                                {
                                    id: '2',
                                    name: 'Option 2',
                                    style: { color: 'yellow' },
                                },
                            ],
                        },
                    })
                }
                return Promise.resolve({})
            }),
        }
    })

    it('should apply default styling when no specific type is matched', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                name: STYLE_DATA_ITEM_NAME,
                valueType: 'TEXT',
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } },
                { properties: {} }, // no data - dropped
            ],
            legend: { items: [] },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(1)
        expect(result.data[0].properties).toMatchObject({
            value: SOME_VALUE,
            color: EVENT_COLOR,
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: LEGEND_ITEM_EVENT,
                    color: EVENT_COLOR,
                    radius: EVENT_RADIUS,
                    count: 1,
                }),
            ])
        )
    })

    it('should include no-data events when noDataLegend is configured (default)', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                name: STYLE_DATA_ITEM_NAME,
                valueType: 'TEXT',
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } },
                { properties: {} },
            ],
            legend: { items: [] },
            noDataLegend: { color: '#aaaaaa' },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(2)
        expect(result.data[0].properties).toMatchObject({
            value: SOME_VALUE,
            color: EVENT_COLOR,
        })
        expect(result.data[1].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#aaaaaa',
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: LEGEND_ITEM_EVENT,
                    count: 1,
                }),
                expect.objectContaining({
                    isNoData: true,
                    color: '#aaaaaa',
                    count: 1,
                }),
            ])
        )
    })

    it('should apply numeric styling when valueType is a number - classification predefined', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: numberValueTypes[3],
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 0.5 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 1.5 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 2.5 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 3.5 } }, // outside range - dropped
                { properties: {} }, // no data - dropped
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // outside range - dropped
            ],
            method: 1,
            legendSet: { id: LEGEND_SET_ID },
            eventPointRadius: 5,
            legend: { items: [] },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(mockEngine.query).toHaveBeenCalled()

        expect(result.data).toHaveLength(3)
        expect(result.data[0].properties).toMatchObject({
            value: 0.5,
            color: 'green',
        })
        expect(result.data[1].properties).toMatchObject({
            value: 1.5,
            color: 'yellow',
        })
        expect(result.data[2].properties).toMatchObject({
            value: 2.5,
            color: 'red',
        })

        expect(result.legend.items).toHaveLength(3)
        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'Low',
                    startValue: 0,
                    endValue: 1,
                    color: 'green',
                    radius: 5,
                    count: 1,
                }),
                expect.objectContaining({
                    name: 'Medium',
                    startValue: 1,
                    endValue: 2,
                    color: 'yellow',
                    radius: 5,
                    count: 1,
                }),
                expect.objectContaining({
                    name: 'High',
                    startValue: 2,
                    endValue: 3,
                    color: 'red',
                    radius: 5,
                    count: 1,
                }),
            ])
        )
        expect(result.legend.unit).toEqual(LEGEND_SET_NAME)
    })

    it('gives each styled event its class name and range, for the data table and its filters', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: numberValueTypes[3],
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 1.5 } },
                { properties: {} },
            ],
            method: 1,
            legendSet: { id: LEGEND_SET_ID },
            legend: { items: [] },
            noDataLegend: { color: '#aaaaaa' },
        }

        const result = await styleByDataItem(config, mockEngine, {
            keyAnalysisDigitGroupSeparator: 'SPACE',
        })

        expect(result.data[0].properties).toMatchObject({
            legend: 'Medium',
            range: '1 – 2',
        })
        expect(result.data[1].properties).toMatchObject({ legend: 'No data' })
        expect(result.data[1].properties.range).toBeUndefined()
    })

    it('should include outside and no-data features when unclassifiedLegend and noDataLegend are configured (predefined)', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: numberValueTypes[3],
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 0.5 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 3.5 } }, // outside range
                { properties: {} }, // no data
            ],
            method: 1,
            legendSet: { id: LEGEND_SET_ID },
            eventPointRadius: 5,
            legend: { items: [] },
            noDataLegend: { color: '#aaaaaa' },
            unclassifiedLegend: { color: '#bbbbbb' },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(3)
        expect(result.data[0].properties).toMatchObject({
            value: 0.5,
            color: 'green',
        })
        expect(result.data[1].properties).toMatchObject({
            value: 3.5,
            color: '#bbbbbb',
        })
        expect(result.data[2].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#aaaaaa',
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'Low',
                    count: 1,
                }),
                expect.objectContaining({
                    isUnclassified: true,
                    color: '#bbbbbb',
                    count: 1,
                }),
                expect.objectContaining({
                    isNoData: true,
                    color: '#aaaaaa',
                    count: 1,
                }),
            ])
        )
    })

    it('should apply numeric styling when valueType is a number - classification auto', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: numberValueTypes[3],
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 0 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 1 } },
                { properties: { [STYLE_DATA_ITEM_ID]: 2 } },
                { properties: {} }, // no data - dropped (no noDataLegend)
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // non-numeric - dropped (no unclassifiedLegend)
            ],
            method: 2,
            classes: 3,
            colorScale: ['#ff0000', '#00ff00', '#0000ff'],
            eventPointRadius: 5,
            legend: { items: [] },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(mockEngine.query).toHaveBeenCalled()

        expect(result.data).toHaveLength(3)
        expect(result.data[0].properties).toMatchObject({
            value: 0,
            color: '#ff0000',
        })
        expect(result.data[1].properties).toMatchObject({
            value: 1,
            color: '#00ff00',
        })
        expect(result.data[2].properties).toMatchObject({
            value: 2,
            color: '#0000ff',
        })

        expect(result.legend.items).toHaveLength(3)
        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    startValue: 0,
                    endValue: 0.67,
                    color: '#ff0000',
                    radius: 5,
                    count: 1,
                }),
                expect.objectContaining({
                    startValue: 0.67,
                    endValue: 1.33,
                    color: '#00ff00',
                    radius: 5,
                    count: 1,
                }),
                expect.objectContaining({
                    startValue: 1.33,
                    endValue: 2,
                    color: '#0000ff',
                    radius: 5,
                    count: 1,
                }),
            ])
        )
        expect(result.legend.unit).toEqual(STYLE_DATA_ITEM_NAME)
    })

    it('should include no-data features when noDataLegend is configured (auto)', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: numberValueTypes[3],
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 0 } },
                { properties: {} }, // no data
            ],
            method: 2,
            classes: 2,
            colorScale: ['#ff0000', '#0000ff'],
            eventPointRadius: 5,
            legend: { items: [] },
            noDataLegend: { color: '#cccccc', name: 'Missing' },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(2)
        expect(result.data[0].properties).toMatchObject({
            value: 0,
            color: '#ff0000',
        })
        expect(result.data[1].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#cccccc',
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    isNoData: true,
                    name: 'Missing',
                    color: '#cccccc',
                    count: 1,
                }),
            ])
        )
    })

    it('should apply boolean styling correctly', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: booleanValueTypes[0],
                values: { true: 'red', false: 'blue' },
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: '1' } },
                { properties: { [STYLE_DATA_ITEM_ID]: '0' } },
                { properties: {} }, // no data - dropped
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // unclassified - dropped
            ],
            legend: { items: [] },
            eventPointRadius: 10,
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(mockEngine.query).toHaveBeenCalled()

        expect(result.data).toHaveLength(2)
        expect(result.data[0].properties).toMatchObject({
            value: 'Yes',
            color: 'red',
        })
        expect(result.data[1].properties).toMatchObject({
            value: 'No',
            color: 'blue',
        })

        expect(result.legend.items).toHaveLength(2)
        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'Yes',
                    color: 'red',
                    radius: 10,
                    count: 1,
                }),
                expect.objectContaining({
                    name: 'No',
                    color: 'blue',
                    radius: 10,
                    count: 1,
                }),
            ])
        )
        expect(result.legend.unit).toEqual(STYLE_DATA_ITEM_NAME)
    })

    it('should include unclassified and no-data events when configured (boolean)', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                valueType: booleanValueTypes[0],
                values: { true: 'red', false: 'blue' },
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: '1' } },
                { properties: {} }, // no data
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // unclassified
            ],
            legend: { items: [] },
            eventPointRadius: 10,
            noDataLegend: { color: '#aaaaaa' },
            unclassifiedLegend: { color: '#bbbbbb' },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(3)
        expect(result.data[1].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#aaaaaa',
        })
        expect(result.data[2].properties).toMatchObject({
            value: SOME_VALUE,
            color: '#bbbbbb',
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    isNoData: true,
                    color: '#aaaaaa',
                    count: 1,
                }),
                expect.objectContaining({
                    isUnclassified: true,
                    color: '#bbbbbb',
                    count: 1,
                }),
            ])
        )
    })

    it('should handle option set styling correctly', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                optionSet: {
                    id: OPTION_SET_ID,
                    options: [{ id: '1' }, { id: '2' }],
                },
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 'Option 1' } },
                { properties: { [STYLE_DATA_ITEM_ID]: 'Option 2' } },
                { properties: {} }, // no data - dropped
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // unclassified - dropped
            ],
            legend: { items: [] },
            eventPointRadius: 8,
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(mockEngine.query).toHaveBeenCalled()

        expect(result.data).toHaveLength(2)
        expect(result.data[0].properties).toMatchObject({
            value: 'Option 1',
            color: 'green',
        })
        expect(result.data[1].properties).toMatchObject({
            value: 'Option 2',
            color: 'yellow',
        })

        expect(result.legend.items).toHaveLength(2)
        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'Option 1',
                    color: 'green',
                    radius: 8,
                    count: 1,
                }),
                expect.objectContaining({
                    name: 'Option 2',
                    color: 'yellow',
                    radius: 8,
                    count: 1,
                }),
            ])
        )
        expect(result.legend.unit).toEqual(OPTION_SET_NAME)
    })

    it('should use the real option color when an option name matches the No data legend label', async () => {
        // Regression test: an option literally named "No data" must keep its
        // own style, not get shadowed by the special No-data legend item
        // (which defaults to the same "No data" label).
        const localMockEngine = {
            query: jest.fn((query, extra) => {
                if (extra.variables?.id === OPTION_SET_ID) {
                    return Promise.resolve({
                        optionSet: {
                            name: OPTION_SET_NAME,
                            options: [
                                {
                                    id: '1',
                                    name: 'Yes',
                                    style: { color: 'green' },
                                },
                                {
                                    id: '2',
                                    name: 'No data',
                                    style: { color: 'blue' },
                                },
                            ],
                        },
                    })
                }
                return Promise.resolve({})
            }),
        }

        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                optionSet: {
                    id: OPTION_SET_ID,
                    options: [{ id: '1' }, { id: '2' }],
                },
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 'No data' } }, // real option value
                { properties: {} }, // actually missing
            ],
            legend: { items: [] },
            eventPointRadius: 8,
            noDataLegend: { color: '#aaaaaa' },
        }

        const result = await styleByDataItem(config, localMockEngine)

        expect(result.data[0].properties).toMatchObject({
            value: 'No data',
            color: 'blue',
        })
        expect(result.data[1].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#aaaaaa',
        })
    })

    it('should include unclassified and no-data events when configured (option set)', async () => {
        const config = {
            styleDataItem: {
                id: STYLE_DATA_ITEM_ID,
                optionSet: {
                    id: OPTION_SET_ID,
                    options: [{ id: '1' }, { id: '2' }],
                },
            },
            data: [
                { properties: { [STYLE_DATA_ITEM_ID]: 'Option 1' } },
                { properties: {} }, // no data
                { properties: { [STYLE_DATA_ITEM_ID]: SOME_VALUE } }, // unclassified
            ],
            legend: { items: [] },
            eventPointRadius: 8,
            noDataLegend: { color: '#aaaaaa' },
            unclassifiedLegend: { color: '#bbbbbb' },
        }

        const result = await styleByDataItem(config, mockEngine)

        expect(result.data).toHaveLength(3)
        expect(result.data[1].properties).toMatchObject({
            value: NOTSET_VALUE,
            color: '#aaaaaa',
        })
        expect(result.data[2].properties).toMatchObject({
            value: SOME_VALUE,
            color: '#bbbbbb',
        })

        expect(result.legend.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    isNoData: true,
                    color: '#aaaaaa',
                    count: 1,
                }),
                expect.objectContaining({
                    isUnclassified: true,
                    color: '#bbbbbb',
                    count: 1,
                }),
            ])
        )
    })
})

describe('addLegendProperties', () => {
    const feature = (colorGroup) => ({
        id: 'a',
        properties: { id: 'a', colorGroup },
    })

    test('adds the legend name and a formatted range from the matching legend item', () => {
        const legend = { items: [{ name: 'Low', startValue: 0, endValue: 10 }] }

        const [{ properties }] = addLegendProperties([feature(0)], legend, {
            keyAnalysisDigitGroupSeparator: 'SPACE',
        })

        expect(properties).toMatchObject({ legend: 'Low', range: '0 – 10' })
    })

    test('names a class without a name by its range, as the layer card shows it', () => {
        const legend = { items: [{ startValue: 0, endValue: 10 }] }

        const [{ properties }] = addLegendProperties([feature(0)], legend, {})

        expect(properties).toMatchObject({ legend: '0 – 10', range: '0 – 10' })
    })

    test('formats the range with the layer’s legendDecimalPlaces', () => {
        const legend = {
            items: [{ name: 'High', startValue: 50.256, endValue: 100.789 }],
        }

        const [{ properties }] = addLegendProperties([feature(0)], legend, {
            legendDecimalPlaces: 1,
        })

        expect(properties.range).toBe('50.3 – 100.8')
    })

    test('rounds the range to the most decimals in the legend when the layer sets none, as the layer card does', () => {
        const legend = {
            items: [
                { startValue: 0, endValue: 1.33 },
                { startValue: 1.33, endValue: 2 },
            ],
        }

        const [{ properties }] = addLegendProperties([feature(1)], legend, {})

        expect(properties).toMatchObject({
            legend: '1.33 – 2.00',
            range: '1.33 – 2.00',
        })
    })

    test('leaves the range out when the legend item has no start and end value', () => {
        const legend = { items: [{ name: 'Uncategorized' }] }

        const [{ properties }] = addLegendProperties([feature(0)], legend, {})

        expect(properties.legend).toBe('Uncategorized')
        expect(properties.range).toBeUndefined()
    })

    test('leaves features without a legend item unchanged', () => {
        const unstyled = feature(undefined)

        expect(addLegendProperties([unstyled], { items: [] }, {})).toEqual([
            unstyled,
        ])
    })
})
