import { SENTINEL_NO_VALUE, TYPE_NUMBER } from '../../constants/dataTable.js'
import {
    buildRowCells,
    getColumnConfig,
    getColumnDistinctValues,
    getDefaultVisibleKeys,
    getOrderedHeaders,
    getSelectedColumnKeys,
    getVisibleHeaders,
} from '../tableColumns.js'

const headers = [
    { name: 'Name', dataKey: 'name' },
    { name: 'Id', dataKey: 'id' },
    { name: 'Value', dataKey: 'rawValue' },
    { name: 'Legend', dataKey: 'legend' },
]

describe('getOrderedHeaders', () => {
    it('returns every header, ordered but never filtered by visibility - even defaultHidden ones', () => {
        const withHiddenColumn = [
            ...headers,
            {
                name: 'Value (Jan 2023)',
                dataKey: 'period_202301_rawValue',
                defaultHidden: true,
            },
        ]
        const result = getOrderedHeaders(withHiddenColumn, {})
        expect(result).toEqual(withHiddenColumn)
    })

    it('still applies ordering', () => {
        const result = getOrderedHeaders(headers, {
            orderedKeys: ['legend', 'name', 'id', 'rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'legend',
            'name',
            'id',
            'rawValue',
        ])
    })

    it('passes through a null/undefined headers list', () => {
        expect(getOrderedHeaders(null)).toBe(null)
    })
})

describe('getVisibleHeaders', () => {
    it('returns all headers unchanged when there are no column settings', () => {
        expect(getVisibleHeaders(headers, null)).toEqual(headers)
    })

    it('passes through a null/undefined headers list', () => {
        expect(getVisibleHeaders(null, null)).toBe(null)
    })

    it('treats an explicit null for any config field the same as it being absent', () => {
        const result = getVisibleHeaders(headers, {
            visibleKeys: null,
            orderedKeys: null,
        })
        expect(result).toEqual(headers)
    })

    it('hides every column when visibleKeys is an explicit empty array', () => {
        expect(getVisibleHeaders(headers, { visibleKeys: [] })).toEqual([])
    })

    it('filters out headers not in visibleKeys', () => {
        const result = getVisibleHeaders(headers, {
            visibleKeys: ['name', 'legend'],
        })
        expect(result.map((h) => h.dataKey)).toEqual(['name', 'legend'])
    })

    it('keeps a header visible when visibleKeys is not set at all', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['name', 'id', 'rawValue', 'legend'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'name',
            'id',
            'rawValue',
            'legend',
        ])
    })

    it('reorders headers according to orderedKeys', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['legend', 'name', 'id', 'rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'legend',
            'name',
            'id',
            'rawValue',
        ])
    })

    it('appends headers missing from orderedKeys at the end, preserving their relative order', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'rawValue',
            'name',
            'id',
            'legend',
        ])
    })

    it('drops a stale dataKey in orderedKeys/visibleKeys that no longer matches any header', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['deletedColumn', 'legend', 'name', 'id', 'rawValue'],
            visibleKeys: ['deletedColumn', 'name', 'legend'],
        })
        expect(result.map((h) => h.dataKey)).toEqual(['legend', 'name'])
    })

    it('combines ordering and visibility', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['legend', 'name', 'id', 'rawValue'],
            visibleKeys: ['legend', 'name', 'rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'legend',
            'name',
            'rawValue',
        ])
    })

    it('excludes defaultHidden headers when there are no column settings yet', () => {
        const withPeriodColumn = [
            ...headers,
            {
                name: 'Value (Jan 2023)',
                dataKey: 'period_202301_rawValue',
                defaultHidden: true,
            },
        ]
        const result = getVisibleHeaders(withPeriodColumn, null)
        expect(result.map((h) => h.dataKey)).toEqual([
            'name',
            'id',
            'rawValue',
            'legend',
        ])
    })

    it('shows a defaultHidden header once explicitly added to visibleKeys', () => {
        const withPeriodColumn = [
            ...headers,
            {
                name: 'Value (Jan 2023)',
                dataKey: 'period_202301_rawValue',
                defaultHidden: true,
            },
        ]
        const result = getVisibleHeaders(withPeriodColumn, {
            visibleKeys: ['name', 'period_202301_rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'name',
            'period_202301_rawValue',
        ])
    })
})

describe('getDefaultVisibleKeys', () => {
    it('includes every header dataKey when none are marked defaultHidden', () => {
        expect(getDefaultVisibleKeys(headers)).toEqual([
            'name',
            'id',
            'rawValue',
            'legend',
        ])
    })

    it('excludes headers marked defaultHidden', () => {
        const withHidden = [
            ...headers,
            {
                name: 'Value (Jan 2023)',
                dataKey: 'period_202301_rawValue',
                defaultHidden: true,
            },
        ]
        expect(getDefaultVisibleKeys(withHidden)).toEqual([
            'name',
            'id',
            'rawValue',
            'legend',
        ])
    })
})

describe('getColumnDistinctValues', () => {
    const typedHeaders = [
        { dataKey: 'name', type: 'string' },
        { dataKey: 'rawValue', type: TYPE_NUMBER },
    ]

    it('returns null when there are no headers or no data yet', () => {
        expect(getColumnDistinctValues([], [{ name: 'A' }])).toBe(null)
        expect(getColumnDistinctValues(typedHeaders, [])).toBe(null)
    })

    it('collects the distinct string value of each column across all rows', () => {
        const data = [
            { name: 'A', rawValue: 1 },
            { name: 'B', rawValue: 2 },
            { name: 'A', rawValue: 1 },
        ]
        const result = getColumnDistinctValues(typedHeaders, data)
        expect(result.name).toEqual({ values: ['A', 'B'], type: 'string' })
        expect(result.rawValue).toEqual({
            values: ['1', '2'],
            type: TYPE_NUMBER,
        })
    })

    it('coalesces undefined/null/empty-string values to the sentinel and omits a column with none at all', () => {
        const data = [{ name: '' }, { name: null }, { rawValue: 5 }]
        const result = getColumnDistinctValues(typedHeaders, data)
        expect(result.name.values).toEqual([SENTINEL_NO_VALUE])
        expect(result.rawValue.values).toEqual([SENTINEL_NO_VALUE, '5'])
    })
})

describe('buildRowCells', () => {
    const rowHeaders = [
        { dataKey: 'name', type: 'string' },
        { dataKey: 'rawValue', type: TYPE_NUMBER },
    ]

    it('builds one cell per header, aligning numbers right and everything else left', () => {
        const item = { id: 'a', name: 'Alpha', rawValue: 5 }
        expect(buildRowCells(item, rowHeaders)).toEqual([
            { dataKey: 'name', value: 'Alpha', align: 'left', itemId: 'a' },
            { dataKey: 'rawValue', value: 5, align: 'right', itemId: 'a' },
        ])
    })

    it('applies a column roundFn before returning the value', () => {
        const item = { id: 'a', rawValue: 1.23456 }
        const withRoundFn = [
            { dataKey: 'rawValue', type: TYPE_NUMBER, roundFn: Math.round },
        ]
        expect(buildRowCells(item, withRoundFn)[0].value).toBe(1)
    })

    it('nulls out a non-numeric value in a number column instead of returning NaN', () => {
        const item = { id: 'a', rawValue: 'not-a-number' }
        expect(buildRowCells(item, rowHeaders)[1].value).toBe(null)
    })
})

describe('columns modal settings', () => {
    const columns = [
        { name: 'Org unit', dataKey: 'orgUnitOwn' },
        { name: 'Value', dataKey: 'rawValue' },
        { name: 'ID', dataKey: 'id', defaultHidden: true },
        { name: 'Legend', dataKey: 'legend' },
    ]

    test('lists the shown columns in their order, the default ones without settings', () => {
        expect(getSelectedColumnKeys(columns)).toEqual([
            'orgUnitOwn',
            'rawValue',
            'legend',
        ])
        expect(
            getSelectedColumnKeys(columns, {
                visibleKeys: ['legend', 'id'],
                orderedKeys: ['legend', 'id', 'orgUnitOwn', 'rawValue'],
            })
        ).toEqual(['legend', 'id'])
    })

    test('stores the chosen columns in their order, the hidden ones after them', () => {
        expect(getColumnConfig(columns, ['legend', 'id'])).toEqual({
            visibleKeys: ['legend', 'id'],
            orderedKeys: ['legend', 'id', 'orgUnitOwn', 'rawValue'],
        })
    })

    test('stores no settings for the default columns, so new default columns show up', () => {
        expect(
            getColumnConfig(columns, ['orgUnitOwn', 'rawValue', 'legend'])
        ).toBeUndefined()
    })
})
