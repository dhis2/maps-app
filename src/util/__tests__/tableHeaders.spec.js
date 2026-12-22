import {
    RENDERER_DATE,
    RENDERER_ORG_UNIT,
    RENDERER_BOOLEAN,
    RENDERER_EVENT_STATUS,
    TYPE_NUMBER,
    TYPE_STRING,
    TYPE_DATE,
    TYPE_DATETIME,
    TYPE_TIME,
} from '../../constants/dataTable.js'
import {
    EVENT_LAYER,
    THEMATIC_LAYER,
    ORG_UNIT_LAYER,
    EARTH_ENGINE_LAYER,
    FACILITY_LAYER,
    GEOJSON_URL_LAYER,
} from '../../constants/layers.js'
import {
    ERROR_NON_HOMOGENOUS_FEATURES,
    getFilterKeysOfChangedClasses,
    getFilterKeysWithoutColumn,
    getHeadersForLayer,
    getLegendClasses,
} from '../tableHeaders.js'

jest.mock('../../components/map/MapApi.js', () => ({
    loadEarthEngineWorker: jest.fn(),
}))

const dataKeys = (result) => result.headers.map((h) => h.dataKey)

describe('getHeadersForLayer - thematic', () => {
    test('single-period: fixed fields plus legend/range/color', () => {
        const result = getHeadersForLayer(THEMATIC_LAYER, {
            isMultiPeriodThematic: false,
        })
        expect(dataKeys(result)).toEqual([
            'id',
            'orgUnitOwn',
            'level',
            'orgUnitPath',
            'rawValue',
            'legend',
            'range',
            'color',
            'type',
        ])
    })

    test('multi-period, non-timeline: org unit headers plus one column per other period', () => {
        const periods = [
            { id: 'p1', name: 'Jan' },
            { id: 'p2', name: 'Feb' },
        ]
        const result = getHeadersForLayer(THEMATIC_LAYER, {
            isMultiPeriodThematic: true,
            isTimelineThematic: false,
            periods,
        })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining([
                'id',
                'orgUnitOwn',
                'orgUnitPath',
                'level',
                'type',
                'period_p1_rawValue',
                'period_p2_rawValue',
            ])
        )
    })

    test('names the period columns after the periods as they are, not as HTML entities', () => {
        const result = getHeadersForLayer(THEMATIC_LAYER, {
            isMultiPeriodThematic: true,
            isTimelineThematic: false,
            periods: [{ id: 'p1', name: "Jan/Feb d'été" }],
        })
        expect(result.headers.map((h) => h.name)).toContain(
            "Value (Jan/Feb d'été)"
        )
    })

    test('multi-period timeline: one column per period, the current one included, so the columns stay the same while the timeline plays', () => {
        const periods = [
            { id: 'p1', name: 'Jan' },
            { id: 'p2', name: 'Feb' },
        ]
        const result = getHeadersForLayer(THEMATIC_LAYER, {
            isMultiPeriodThematic: true,
            isTimelineThematic: true,
            periods,
        })
        expect(dataKeys(result)).toContain('period_p1_rawValue')
        expect(dataKeys(result)).toContain('period_p2_rawValue')
    })

    test('multi-period timeline: the columns that follow the timeline are named "current period", apart from the fixed period columns', () => {
        const result = getHeadersForLayer(THEMATIC_LAYER, {
            isMultiPeriodThematic: true,
            isTimelineThematic: true,
            periods: [{ id: 'p1', name: 'Jan' }],
        })
        const names = result.headers.map((h) => h.name)
        expect(names).toEqual(
            expect.arrayContaining([
                'Value (current period)',
                'Legend (current period)',
                'Range (current period)',
                'Color (current period)',
                'Value (Jan)',
            ])
        )
    })
})

describe('getHeadersForLayer - event', () => {
    test('fixed org unit/id/eventdate fields plus valid-uid custom fields from layerHeaders', () => {
        const layerHeaders = [
            {
                name: 'w75KJ2mc4zz',
                column: 'Age',
                valueType: 'INTEGER',
            },
            { name: 'not-a-uid', column: 'Ignored', valueType: 'TEXT' },
        ]
        const result = getHeadersForLayer(EVENT_LAYER, { layerHeaders })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining([
                'id',
                'orgUnitId',
                'orgUnitOwn',
                'eventdate',
                'orgUnitPath',
                'w75KJ2mc4zz',
            ])
        )
        expect(dataKeys(result)).not.toContain('not-a-uid')
        const ageHeader = result.headers.find(
            (h) => h.dataKey === 'w75KJ2mc4zz'
        )
        expect(ageHeader.type).toBe(TYPE_NUMBER)
        const eventdateHeader = result.headers.find(
            (h) => h.dataKey === 'eventdate'
        )
        expect(eventdateHeader.type).toBe(TYPE_DATE)
    })

    test('custom DATE/DATETIME/TIME/AGE fields get their matching type, option-set-backed fields stay TYPE_STRING', () => {
        const layerHeaders = [
            { name: 'w75KJ2mc4zz', column: 'Date of birth', valueType: 'DATE' },
            {
                name: 'zDhUuAYrxNC',
                column: 'Registered at',
                valueType: 'DATETIME',
            },
            { name: 'oZg33kd9taw', column: 'Visit time', valueType: 'TIME' },
            { name: 'a1b2c3d4e5f', column: 'Age', valueType: 'AGE' },
            {
                name: 'b2c3d4e5f6a',
                column: 'Gender',
                valueType: 'TEXT',
                optionSet: { id: 'os1' },
            },
            {
                name: 'c3d4e5f6a7b',
                column: 'Referred by facility',
                valueType: 'ORGANISATION_UNIT',
            },
            {
                name: 'd4e5f6a7b8c',
                column: 'Follow-up',
                valueType: 'BOOLEAN',
            },
            { name: 'eventstatus', column: 'Event status', valueType: 'TEXT' },
        ]
        const result = getHeadersForLayer(EVENT_LAYER, { layerHeaders })
        const headerFor = (dataKey) =>
            result.headers.find((h) => h.dataKey === dataKey)
        const typeOf = (dataKey) => headerFor(dataKey).type
        expect(typeOf('w75KJ2mc4zz')).toBe(TYPE_DATE)
        expect(typeOf('zDhUuAYrxNC')).toBe(TYPE_DATETIME)
        expect(typeOf('oZg33kd9taw')).toBe(TYPE_TIME)
        expect(typeOf('a1b2c3d4e5f')).toBe(TYPE_DATE)
        expect(typeOf('b2c3d4e5f6a')).toBe(TYPE_STRING)
        expect(typeOf('c3d4e5f6a7b')).toBe(TYPE_STRING)
        expect(typeOf('d4e5f6a7b8c')).toBe(TYPE_STRING)
        expect(headerFor('w75KJ2mc4zz').renderer).toBe(RENDERER_DATE)
        expect(headerFor('zDhUuAYrxNC').renderer).toBe(RENDERER_DATE)
        expect(headerFor('oZg33kd9taw').renderer).toBe(RENDERER_DATE)
        expect(headerFor('a1b2c3d4e5f').renderer).toBe(RENDERER_DATE)
        expect(headerFor('b2c3d4e5f6a').renderer).toBeUndefined()
        expect(headerFor('c3d4e5f6a7b').renderer).toBe(RENDERER_ORG_UNIT)
        expect(headerFor('d4e5f6a7b8c').renderer).toBe(RENDERER_BOOLEAN)
        expect(headerFor('eventstatus').renderer).toBe(RENDERER_EVENT_STATUS)
    })

    test('option-set-backed custom field carries the optionSet id onto the header', () => {
        const layerHeaders = [
            {
                name: 'b2c3d4e5f6a',
                column: 'Gender',
                valueType: 'TEXT',
                optionSet: { id: 'os1' },
            },
        ]
        const result = getHeadersForLayer(EVENT_LAYER, { layerHeaders })
        const header = result.headers.find((h) => h.dataKey === 'b2c3d4e5f6a')
        expect(header.optionSet).toEqual({ id: 'os1' })
    })

    test('adds the org unit boundary column only when countEventsOutsideOrgUnits is set', () => {
        const without = getHeadersForLayer(EVENT_LAYER, { layerHeaders: [] })
        const withBoundary = getHeadersForLayer(EVENT_LAYER, {
            layerHeaders: [],
            countEventsOutsideOrgUnits: true,
        })
        expect(dataKeys(without)).not.toContain('ouBoundary')
        expect(dataKeys(withBoundary)).toContain('ouBoundary')
    })

    test('does not duplicate the fixed "Last updated" column when the analytics response happens to include a same-named header ("lastupdated" coincidentally matches the 11-char isValidUid shape)', () => {
        const layerHeaders = [
            {
                name: 'lastupdated',
                column: 'Last updated on',
                valueType: 'DATE',
            },
        ]
        const result = getHeadersForLayer(EVENT_LAYER, { layerHeaders })
        const lastUpdatedHeaders = result.headers.filter(
            (h) => h.dataKey === 'lastupdated'
        )
        expect(lastUpdatedHeaders).toHaveLength(1)
        expect(lastUpdatedHeaders[0]).toMatchObject({
            name: 'Last updated',
            type: TYPE_DATETIME,
        })
    })

    test('adds legend/range/color whether styled by a data item or not, as the layer card always shows a legend', () => {
        const result = getHeadersForLayer(EVENT_LAYER, { layerHeaders: [] })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining(['legend', 'range', 'color'])
        )
    })
})

describe('getHeadersForLayer - org unit / facility', () => {
    test('org unit: fixed fields plus whichever style columns the data actually has', () => {
        const result = getHeadersForLayer(ORG_UNIT_LAYER, {
            data: [{ color: '#fff' }, { icon: 'x.png' }],
        })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining([
                'id',
                'orgUnitOwn',
                'level',
                'type',
                'orgUnitPath',
                'color',
                'icon',
            ])
        )
        expect(dataKeys(result)).not.toContain('group')
    })

    test('facility: same style-detection behavior as org unit, with a smaller fixed field set', () => {
        const result = getHeadersForLayer(FACILITY_LAYER, {
            data: [{ group: 'g1' }],
        })
        expect(dataKeys(result)).toEqual([
            'id',
            'orgUnitOwn',
            'level',
            'orgUnitPath',
            'group',
            'type',
        ])
    })

    test('styled by a group set: Legend, Group, Color and Icon in the places of thematic Legend, Range and Color', () => {
        const result = getHeadersForLayer(FACILITY_LAYER, {
            data: [
                { legend: 'CHC', group: 'CHC', icon: 'c.png' },
                {
                    legend: 'Unclassified',
                    color: '#ccc',
                    icon: 'unclassified',
                },
            ],
        })
        expect(dataKeys(result)).toEqual([
            'id',
            'orgUnitOwn',
            'level',
            'orgUnitPath',
            'legend',
            'group',
            'color',
            'icon',
            'type',
        ])
    })

    test('facility: Color and Icon start hidden beside the Legend, which shows the icon; without a Legend, Color shows', () => {
        const result = getHeadersForLayer(FACILITY_LAYER, {
            data: [
                { legend: 'Unclassified', color: '#ccc', icon: 'unclassified' },
            ],
        })
        const header = (dataKey) =>
            result.headers.find((h) => h.dataKey === dataKey)
        expect(header('color').defaultHidden).toBe(true)
        expect(header('icon').defaultHidden).toBe(true)
        expect(
            getHeadersForLayer(ORG_UNIT_LAYER, {
                data: [{ color: '#ccc' }],
            }).headers.find((h) => h.dataKey === 'color').defaultHidden
        ).toBeUndefined()
    })
})

describe('getHeadersForLayer - earth engine', () => {
    test('class-based aggregation: one column per legend item, rounded to 2 decimal places', () => {
        const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
            aggregationType: 'percentage',
            legend: {
                title: 'Land cover',
                items: [{ value: 1, name: 'Forest' }],
            },
        })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining([
                'id',
                'orgUnitOwn',
                'orgUnitPath',
                'type',
                '1',
            ])
        )
        const classHeader = result.headers.find((h) => h.dataKey === '1')
        expect(classHeader.name).toBe('Forest')
        expect(classHeader.roundFn(1.23456)).toBe(1.23)
        expect(classHeader.decimals).toBe(2)
    })

    test('non-class aggregation array: one title-cased column per aggregation type', () => {
        const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
            aggregationType: ['mean'],
            legend: { title: 'Rainfall', items: [] },
            data: [{ mean: 12.3456 }],
        })
        const meanHeader = result.headers.find((h) => h.dataKey === 'mean')
        expect(meanHeader.name).toBe('Mean Rainfall')
        expect(meanHeader.type).toBe(TYPE_NUMBER)
    })

    test('the number of decimals the cells round to goes with the header, for the filter', () => {
        const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
            aggregationType: ['mean', 'sum'],
            legend: { title: 'Population', items: [] },
            data: [
                { mean: 0.1601, sum: 42327.3057 },
                { mean: 0.0781, sum: 113219.12 },
            ],
        })
        const header = (dataKey) =>
            result.headers.find((h) => h.dataKey === dataKey)
        expect(header('mean').decimals).toBe(4)
        expect(header('sum').decimals).toBe(0)
        expect(header('sum').roundFn(42327.3057)).toBe(42327)
    })

    describe('band columns', () => {
        const bands = {
            multiple: true,
            list: [
                { id: 'M_0', name: 'Male 0 - 1 years' },
                { id: 'F_0', name: 'Female 0 - 1 years' },
                { id: 'M_1', name: 'Male 1 - 4 years' },
            ],
        }
        const legend = { title: 'Population', items: [] }
        const bandColumns = (result) =>
            result.headers
                .filter(
                    (h) =>
                        h.defaultHidden &&
                        h.type === TYPE_NUMBER &&
                        h.dataKey !== 'level'
                )
                .map(({ name, dataKey }) => ({ name, dataKey }))

        test('adds a hidden column per selected band, named after the band for one aggregation', () => {
            const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
                aggregationType: ['sum'],
                legend,
                bands,
                band: ['M_0', 'F_0'],
            })
            expect(bandColumns(result)).toEqual([
                { name: 'Male 0 - 1 years', dataKey: 'M_0' },
                { name: 'Female 0 - 1 years', dataKey: 'F_0' },
            ])
        })

        test('adds a column per band and aggregation, as the worker names them', () => {
            const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
                aggregationType: ['sum', 'mean'],
                legend,
                bands,
                band: ['M_0', 'F_0'],
            })
            expect(bandColumns(result).map((h) => h.dataKey)).toEqual([
                'M_0_sum',
                'M_0_mean',
                'F_0_sum',
                'F_0_mean',
            ])
        })

        test('adds none for a single band, whose values are the aggregation columns', () => {
            const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
                aggregationType: ['sum'],
                legend,
                bands,
                band: ['M_0'],
            })
            expect(bandColumns(result)).toEqual([])
        })

        test('a band column rounds as its cells, for its filter too', () => {
            const result = getHeadersForLayer(EARTH_ENGINE_LAYER, {
                aggregationType: ['sum'],
                legend,
                bands,
                band: ['M_0', 'F_0'],
                data: [{ sum: 10, M_0: 412.57, F_0: 398.1 }],
            })
            const male = result.headers.find((h) => h.dataKey === 'M_0')
            expect(male.decimals).toBe(2)
            expect(male.roundFn(412.5712)).toBe(412.57)
        })
    })
})

describe('getHeadersForLayer - geoJsonUrl', () => {
    test('homogenous features: derives headers from the first feature', () => {
        const rawData = [
            {
                geometry: { type: 'Point' },
                properties: { name: 'A', color: '#f00' },
            },
            {
                geometry: { type: 'Point' },
                properties: { name: 'B', color: '#0f0' },
            },
        ]
        const result = getHeadersForLayer(GEOJSON_URL_LAYER, { rawData })
        expect(dataKeys(result)).toEqual(
            expect.arrayContaining(['name', 'color'])
        )
    })

    test('non-homogenous geometry types: returns an error code instead of headers', () => {
        const rawData = [
            { geometry: { type: 'Point' }, properties: {} },
            { geometry: { type: 'LineString' }, properties: {} },
        ]
        const result = getHeadersForLayer(GEOJSON_URL_LAYER, { rawData })
        expect(result).toEqual({ errorCode: ERROR_NON_HOMOGENOUS_FEATURES })
    })

    test('a Polygon/MultiPolygon mix is homogenous (matches the loader’s own Multi-normalization)', () => {
        const rawData = [
            { geometry: { type: 'Polygon' }, properties: { name: 'A' } },
            { geometry: { type: 'MultiPolygon' }, properties: { name: 'B' } },
        ]
        const result = getHeadersForLayer(GEOJSON_URL_LAYER, { rawData })
        expect(result.errorCode).toBeUndefined()
        expect(dataKeys(result)).toEqual(expect.arrayContaining(['name']))
    })
})

describe('getHeadersForLayer - unknown layer type', () => {
    test('returns null headers rather than throwing', () => {
        expect(getHeadersForLayer('somethingElse', {})).toEqual({
            headers: null,
        })
    })
})

describe('getHeadersForLayer - columns shown by default', () => {
    const shown = (result) =>
        result.headers.filter((h) => !h.defaultHidden).map((h) => h.name)

    test('a thematic layer shows the org unit, its value and its class; the rest is in the columns modal', () => {
        expect(shown(getHeadersForLayer(THEMATIC_LAYER, {}))).toEqual([
            'Org unit',
            'Value',
            'Legend',
        ])
    })

    test.each([
        [false, ['Org unit', 'Value (2023)', 'Value (2024)']],
        [
            true,
            ['Org unit', 'Value (current period)', 'Legend (current period)'],
        ],
    ])(
        'a thematic layer by period (timeline: %s) shows its current period, else its value for each period',
        (isTimelineThematic, expected) => {
            const periods = [
                { id: '2023', name: '2023' },
                { id: '2024', name: '2024' },
            ]
            const result = getHeadersForLayer(THEMATIC_LAYER, {
                isMultiPeriodThematic: true,
                isTimelineThematic,
                periods,
            })
            expect(shown(result)).toEqual(expected)
        }
    )

    test('an org unit layer styled by a group set shows the org unit and its class', () => {
        const data = [{ legend: 'CHC', group: 'CHC', color: '#ff0000' }]
        expect(shown(getHeadersForLayer(ORG_UNIT_LAYER, { data }))).toEqual([
            'Org unit',
            'Legend',
        ])
    })

    test('an event layer shows the data elements it is styled or labelled by, not the others', () => {
        const dataElement = (name, column) => ({
            name,
            column,
            valueType: 'NUMBER',
        })
        const result = getHeadersForLayer(EVENT_LAYER, {
            layerHeaders: [
                { name: 'eventstatus', column: 'Event status' },
                dataElement('deStyle0001', 'Weight'),
                dataElement('deLabel0001', 'Height'),
                dataElement('deOther0001', 'Age'),
            ],
            styleDataItem: { id: 'deStyle0001' },
            labelDataItem: { id: 'deLabel0001' },
        })
        expect(shown(result)).toEqual([
            'Org unit',
            'Event date',
            'Event status',
            'Weight',
            'Height',
            'Legend',
        ])
    })

    test('an event layer not styled by a data element shows its Legend, which names the event', () => {
        const result = getHeadersForLayer(EVENT_LAYER, {
            layerHeaders: [{ name: 'eventstatus', column: 'Event status' }],
        })
        expect(shown(result)).toEqual([
            'Org unit',
            'Event date',
            'Event status',
            'Legend',
        ])
    })
})

describe('getFilterKeysWithoutColumn', () => {
    const AGE = 'w75KJ2mc4zz'
    const WEIGHT = 'oZg33kd9taw'
    const dataFilters = {
        [AGE]: { type: 'number', operator: 'gt', value: '5' },
        legend: { type: 'text', operator: 'in', values: ['Low'] },
    }
    const eventLayer = (props) => ({
        layer: EVENT_LAYER,
        isLoaded: true,
        data: [{ properties: { id: 'e1' } }],
        headers: [
            { name: AGE, column: 'Age', valueType: 'INTEGER' },
            { name: WEIGHT, column: 'Weight', valueType: 'NUMBER' },
        ],
        styleDataItem: { id: AGE },
        dataFilters,
        ...props,
    })

    test('keeps every filter while the layer still has their columns, styled by another data element', () => {
        const layer = eventLayer({ styleDataItem: { id: WEIGHT } })
        expect(getFilterKeysWithoutColumn(layer)).toEqual([])
    })

    test('lists the filters of columns the layer no longer has, which would hide every feature', () => {
        const layer = eventLayer({ headers: [], styleDataItem: undefined })
        expect(getFilterKeysWithoutColumn(layer)).toEqual([AGE])
    })

    test('lists the filter of an Earth Engine statistic no longer calculated', () => {
        const layer = {
            layer: EARTH_ENGINE_LAYER,
            isLoaded: true,
            data: [{ properties: { id: 'ou1' } }],
            aggregationType: ['max'],
            legend: { title: 'Population', items: [] },
            dataFilters: {
                mean: { type: 'number', operator: 'gt', value: '5' },
                max: { type: 'number', operator: 'gt', value: '5' },
            },
        }
        expect(getFilterKeysWithoutColumn(layer)).toEqual(['mean'])
    })

    test.each([
        ['is loading', { isLoaded: false }],
        ['failed to load', { loadError: 'Failed' }],
        ['has no features', { data: [] }],
    ])('keeps the filters while the layer %s', (_, props) => {
        const layer = eventLayer({ headers: [], ...props })
        expect(getFilterKeysWithoutColumn(layer)).toEqual([])
    })
})

describe('getFilterKeysOfChangedClasses', () => {
    const dataFilters = {
        legend: { type: 'text', operator: 'in', values: ['Low'] },
        range: { type: 'text', operator: 'in', values: ['0 – 10'] },
        color: { type: 'text', operator: 'in', values: ['#ffffb2'] },
        group: { type: 'text', operator: 'in', values: ['CHC'] },
        icon: { type: 'text', operator: 'in', values: ['05.png'] },
        rawValue: { type: 'number', operator: 'gt', value: '5' },
    }
    const CLASS_KEYS = ['legend', 'range', 'color', 'group', 'icon']
    const low = { name: 'Low', startValue: 0, endValue: 10, color: '#ffffb2' }
    const high = {
        name: 'High',
        startValue: 10,
        endValue: 20,
        color: '#bd0026',
    }
    const changedKeys = (previousLegend, legend) =>
        getFilterKeysOfChangedClasses(getLegendClasses(previousLegend), {
            legend,
            dataFilters,
        })

    test.each([
        [
            'an event layer is no longer styled by a data element',
            { items: [low, high] },
            { items: [{ name: 'Event', color: '#333333' }] },
        ],
        [
            'automatic classes keep their names but span other values',
            { items: [low, high] },
            {
                items: [
                    { ...low, endValue: 12 },
                    { ...high, startValue: 12 },
                ],
            },
        ],
        [
            'an org unit layer shows another group set',
            { items: [{ name: 'CHC', image: '/images/orgunitgroup/05.png' }] },
            {
                items: [
                    { name: 'Public', image: '/images/orgunitgroup/21.png' },
                ],
            },
        ],
        [
            'single color bubbles span other values',
            {
                items: [],
                bubbles: { color: '#1d91c0', minValue: 6, maxValue: 3878 },
            },
            {
                items: [],
                bubbles: { color: '#1d91c0', minValue: 2, maxValue: 950 },
            },
        ],
    ])('removes the class filters when %s', (_, previousLegend, legend) => {
        expect(changedKeys(previousLegend, legend)).toEqual(CLASS_KEYS)
    })

    test('keeps the filters when the classes stay, whatever their counts, as for a legend set after a period change', () => {
        expect(
            changedKeys(
                { items: [{ ...low, count: 4 }, high] },
                { items: [{ ...low, count: 9 }, high] }
            )
        ).toEqual([])
    })

    test('keeps the filters on a first load, with no legend to compare', () => {
        expect(changedKeys(undefined, { items: [low] })).toEqual([])
    })

    test('keeps the filters when the load failed, with no new legend', () => {
        expect(changedKeys({ items: [low] }, undefined)).toEqual([])
    })
})
