import { SENTINEL_NO_VALUE, TYPE_NUMBER } from '../../constants/dataTable.js'
import {
    buildRowCells,
    getColumnConfig,
    getColumnDistinctValues,
    getDefaultVisibleKeys,
    getFilteredOrSortedKeys,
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
            shownKeys: null,
            hiddenKeys: null,
            orderedKeys: null,
        })
        expect(result).toEqual(headers)
    })

    it('filters out headers in hiddenKeys', () => {
        const result = getVisibleHeaders(headers, {
            hiddenKeys: ['id', 'rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual(['name', 'legend'])
    })

    it('keeps a header visible when only the order is set', () => {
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

    it('drops a stale dataKey in the settings that no longer matches any header', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['deletedColumn', 'legend', 'name', 'id', 'rawValue'],
            shownKeys: ['deletedColumn'],
            hiddenKeys: ['deletedColumn', 'id', 'rawValue'],
        })
        expect(result.map((h) => h.dataKey)).toEqual(['legend', 'name'])
    })

    it('combines ordering and visibility', () => {
        const result = getVisibleHeaders(headers, {
            orderedKeys: ['legend', 'name', 'id', 'rawValue'],
            hiddenKeys: ['id'],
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

    it('shows a defaultHidden header once explicitly added to shownKeys', () => {
        const withPeriodColumn = [
            ...headers,
            {
                name: 'Value (Jan 2023)',
                dataKey: 'period_202301_rawValue',
                defaultHidden: true,
            },
        ]
        const result = getVisibleHeaders(withPeriodColumn, {
            shownKeys: ['period_202301_rawValue'],
            hiddenKeys: ['id', 'rawValue', 'legend'],
        })
        expect(result.map((h) => h.dataKey)).toEqual([
            'name',
            'period_202301_rawValue',
        ])
    })
})

describe('getFilteredOrSortedKeys', () => {
    test('lists the filtered columns and the sorted one', () => {
        expect(
            getFilteredOrSortedKeys({
                dataFilters: { legend: {}, rawValue: {} },
                dataTableSort: { sortField: 'name', sortDirection: 'asc' },
            })
        ).toEqual(['legend', 'rawValue', 'name'])
    })

    test('lists nothing without filters, nor a sort back to the layer order', () => {
        expect(
            getFilteredOrSortedKeys({ dataTableSort: { sortField: null } })
        ).toEqual([])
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
                shownKeys: ['id'],
                hiddenKeys: ['orgUnitOwn', 'rawValue'],
                orderedKeys: ['legend', 'id'],
            })
        ).toEqual(['legend', 'id'])
    })

    test('stores the ticked and unticked columns, and the order the user changed', () => {
        expect(getColumnConfig(columns, ['legend', 'id'])).toEqual({
            shownKeys: ['id'],
            hiddenKeys: ['orgUnitOwn', 'rawValue'],
            orderedKeys: ['legend', 'id'],
        })
    })

    test('stores no order when the columns keep the layer order', () => {
        expect(getColumnConfig(columns, ['orgUnitOwn', 'legend'])).toEqual({
            shownKeys: [],
            hiddenKeys: ['rawValue'],
        })
    })

    test('stores no settings for the default columns, so new default columns show up', () => {
        expect(
            getColumnConfig(columns, ['orgUnitOwn', 'rawValue', 'legend'])
        ).toBeUndefined()
    })
})

describe('columns chosen in the modal, before and after a layer edit', () => {
    const AGE = { name: 'Age', dataKey: 'age' }
    const WEIGHT = { name: 'Weight', dataKey: 'weight', defaultHidden: true }
    const HEIGHT = { name: 'Height', dataKey: 'height', defaultHidden: true }
    const ORG_UNIT = { name: 'Org unit', dataKey: 'orgUnit' }
    const DATE = { name: 'Event date', dataKey: 'eventdate' }
    const LEGEND = { name: 'Legend', dataKey: 'legend' }
    // An event layer styled by Age, then by Height
    const styledByAge = [ORG_UNIT, DATE, AGE, WEIGHT, HEIGHT, LEGEND]
    const styledByHeight = [
        ORG_UNIT,
        DATE,
        { ...AGE, defaultHidden: true },
        WEIGHT,
        { ...HEIGHT, defaultHidden: false },
        LEGEND,
    ]

    const shown = (headers, config, filteredOrSortedKeys) =>
        getSelectedColumnKeys(headers, config, filteredOrSortedKeys)

    test('show the chosen columns in their order', () => {
        const chosen = ['legend', 'orgUnit', 'weight']
        const config = getColumnConfig(styledByAge, chosen)
        expect(shown(styledByAge, config)).toEqual(chosen)
    })

    test('stay the layer defaults when the choice is the defaults', () => {
        const defaults = ['orgUnit', 'eventdate', 'age', 'legend']
        expect(getColumnConfig(styledByAge, defaults)).toBeUndefined()
        expect(shown(styledByAge, undefined)).toEqual(defaults)
    })

    test('keep a ticked column and an unticked one after the edit', () => {
        const config = getColumnConfig(styledByAge, [
            'orgUnit',
            'age',
            'weight',
            'legend',
        ])
        expect(shown(styledByHeight, config)).toEqual(
            expect.arrayContaining(['weight'])
        )
        expect(shown(styledByHeight, config)).not.toContain('eventdate')
    })

    test('follow the layer for the columns the user did not choose: the new styling data element shows, the old one hides', () => {
        const config = getColumnConfig(styledByAge, [
            'orgUnit',
            'age',
            'weight',
            'legend',
        ])
        expect(shown(styledByHeight, config)).toEqual([
            'orgUnit',
            'weight',
            'height',
            'legend',
        ])
    })

    test('keep the order the user set, with the columns the edit shows at the end', () => {
        const config = getColumnConfig(styledByAge, [
            'legend',
            'orgUnit',
            'eventdate',
            'age',
        ])
        expect(shown(styledByHeight, config)).toEqual([
            'legend',
            'orgUnit',
            'eventdate',
            'height',
        ])
    })

    test('keep a filtered or sorted column shown when the edit would hide it', () => {
        expect(shown(styledByHeight, undefined, ['age'])).toEqual([
            'orgUnit',
            'eventdate',
            'age',
            'height',
            'legend',
        ])
    })

    test('hide a column the user unticked, even when sorted, so hiding it resets the sort', () => {
        const config = getColumnConfig(styledByAge, [
            'orgUnit',
            'eventdate',
            'legend',
        ])
        expect(shown(styledByAge, config, ['age'])).toEqual([
            'orgUnit',
            'eventdate',
            'legend',
        ])
    })

    test('show the layer defaults when none of the chosen columns is left', () => {
        const config = getColumnConfig(styledByAge, ['weight'])
        const otherStage = [ORG_UNIT, DATE]
        expect(shown(otherStage, config)).toEqual(['orgUnit', 'eventdate'])
    })
})
