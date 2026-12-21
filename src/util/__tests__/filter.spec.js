import { SENTINEL_ANY_VALUE } from '../../constants/dataTable.js'
import {
    filterData,
    getConditionTest,
    getFilterError,
    getFilterMessage,
    isEmptyFilter,
    isSameFilter,
    normalizeFilter,
    toFilterKey,
} from '../filter.js'

describe('filterData', () => {
    it('should return the original data if no filters are provided', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
        expect(filterData(data)).toEqual(data)
    })

    it('should filter data based on a string filter', () => {
        const data = [{ a: 'apple' }, { a: 'banana' }, { a: 'cherry' }]
        const filters = { a: 'a' }
        expect(filterData(data, filters)).toEqual([
            { a: 'apple' },
            { a: 'banana' },
        ])
    })

    it('should filter data based on a string filter where the value is considered numeric', () => {
        const data = [{ a: '1' }, { a: '2' }, { a: '3' }]
        const filters = { a: '2' }
        expect(filterData(data, filters)).toEqual([{ a: '2' }])
    })

    it('should filter data based on a numeric filter', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
        const filters = { a: '>1' }
        expect(filterData(data, filters)).toEqual([{ a: 2 }, { a: 3 }])
    })

    it('should handle complex numeric filters', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 5 }]
        const filters = { a: '>1&<5' }
        expect(filterData(data, filters)).toEqual([
            { a: 2 },
            { a: 3 },
            { a: 4 },
        ])
    })

    it('should filter data using >= operator', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
        const filters = { a: '>=2' }
        expect(filterData(data, filters)).toEqual([{ a: 2 }, { a: 3 }])
    })

    it('should filter data using <= operator', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
        const filters = { a: '<=2' }
        expect(filterData(data, filters)).toEqual([{ a: 1 }, { a: 2 }])
    })

    it('should handle complex numeric filters with >= and <=', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 5 }]
        const filters = { a: '>=2&<=4' }
        expect(filterData(data, filters)).toEqual([
            { a: 2 },
            { a: 3 },
            { a: 4 },
        ])
    })

    it('should handle multiple string filters', () => {
        const data = [
            { a: 'apple', b: 'cow' },
            { a: 'banana', b: 'horse' },
            { a: 'cherry', b: 'dog' },
        ]
        const filters = { a: 'a', b: 'r' }
        expect(filterData(data, filters)).toEqual([{ a: 'banana', b: 'horse' }])
    })

    it('should OR-match an array filter against the raw stored value', () => {
        const data = [{ a: 'High' }, { a: 'Medium' }, { a: 'Low' }]
        const filters = { a: ['High', 'Low'] }
        expect(filterData(data, filters)).toEqual([{ a: 'High' }, { a: 'Low' }])
    })

    it('should not filter any rows when the array filter is empty', () => {
        const data = [{ a: 'High' }, { a: 'Low' }]
        const filters = { a: [] }
        expect(filterData(data, filters)).toEqual([{ a: 'High' }, { a: 'Low' }])
    })

    it('should match array filters against non-string values by exact string coercion', () => {
        const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
        const filters = { a: ['1', '3'] }
        expect(filterData(data, filters)).toEqual([{ a: 1 }, { a: 3 }])
    })

    it('should combine an array filter on one field with a string filter on another', () => {
        const data = [
            { a: 'High', b: 'cow' },
            { a: 'High', b: 'horse' },
            { a: 'Low', b: 'horse' },
        ]
        const filters = { a: ['High'], b: 'horse' }
        expect(filterData(data, filters)).toEqual([{ a: 'High', b: 'horse' }])
    })

    it('SENTINEL_ANY_VALUE matches every row with a non-blank value, the opposite of the blank sentinel', () => {
        const data = [{ a: 'High' }, { a: '' }, { a: null }, { a: 'Low' }]
        const filters = { a: [SENTINEL_ANY_VALUE] }
        expect(filterData(data, filters)).toEqual([{ a: 'High' }, { a: 'Low' }])
    })

    it('combining SENTINEL_ANY_VALUE with the blank sentinel ("") matches every row', () => {
        const data = [{ a: 'High' }, { a: '' }, { a: null }]
        const filters = { a: [SENTINEL_ANY_VALUE, ''] }
        expect(filterData(data, filters)).toEqual(data)
    })

    describe('org-unit value filter ({ values, searchDerived, searchText }) - a committed free-text search on an org-unit-flavored plain-text column, resolved to matching raw values up front (see FilterInput.jsx)', () => {
        const data = [{ a: 'moyowaId' }, { a: 'otherId' }, { a: null }]

        it('matches rows whose raw value is in the resolved values list', () => {
            const filters = {
                a: { values: ['moyowaId'], searchDerived: true },
            }
            expect(filterData(data, filters)).toEqual([{ a: 'moyowaId' }])
        })

        it('matches no rows when nothing resolved (distinct from an empty checkbox array, which matches everything)', () => {
            const filters = { a: { values: [], searchDerived: true } }
            expect(filterData(data, filters)).toEqual([])
        })
    })
})

describe('filterData with column filters', () => {
    const rows = [
        { name: 'Bo', value: 12, date: '2024-03-01 09:15:00.0', time: '08:10' },
        { name: 'Kénéma', value: 4, date: '2024-05-20', time: '13:30' },
        { name: 'Bombali', value: null, date: null, time: '' },
        { name: 'Kono', value: '  ', date: '', time: null },
    ]
    const keep = (field, filter) =>
        filterData(rows, { [field]: filter }).map((row) => row.name)
    const condition = (type, operator, [value, value2] = []) => ({
        type,
        operator,
        value,
        value2,
    })
    const list = (operator, values) => ({ type: 'number', operator, values })

    test.each([
        ['contains', ['BO'], ['Bo', 'Bombali']],
        ['notContains', ['bo'], ['Kénéma', 'Kono']],
        ['is', [' bo '], ['Bo']],
        ['isNot', ['bo'], ['Kénéma', 'Bombali', 'Kono']],
        ['startsWith', ['k'], ['Kénéma', 'Kono']],
        ['endsWith', ['MA'], ['Kénéma']],
        ['contains', ['kenema'], ['Kénéma']],
    ])('text %s %j: ignores case, accents and spaces', (op, values, names) => {
        expect(keep('name', condition('text', op, values))).toEqual(names)
    })

    test.each([
        ['eq', [12], ['Bo']],
        ['gt', [4], ['Bo']],
        ['gte', [4], ['Bo', 'Kénéma']],
        ['lt', [12], ['Kénéma']],
        ['lte', [12], ['Bo', 'Kénéma']],
        ['between', [4, 12], ['Bo', 'Kénéma']],
    ])(
        'number %s %j leaves out the rows without a value',
        (op, values, names) => {
            expect(keep('value', condition('number', op, values))).toEqual(
                names
            )
        }
    )

    test.each([
        ['text notContains', 'name', condition('text', 'notContains', ['bo'])],
        ['text isNot', 'name', condition('text', 'isNot', ['bo'])],
        ['number neq', 'value', condition('number', 'neq', [12])],
    ])(
        '%s keeps the rows without a value, which are not that value either',
        (_, field, filter) => {
            expect(
                filterData(
                    [{ [field]: null }, { [field]: '  ' }, { [field]: 'x' }],
                    { [field]: filter }
                )
            ).toHaveLength(3)
        }
    )

    test.each([
        ['empty', ['Bombali', 'Kono']],
        ['notEmpty', ['Bo', 'Kénéma']],
    ])('%s: missing, empty and blank values have no value', (op, names) => {
        expect(keep('value', { type: 'number', operator: op })).toEqual(names)
    })

    test('a number that isn’t one has no value', () => {
        expect(
            filterData([{ value: Number.NaN }, { value: 3 }], {
                value: { type: 'number', operator: 'notEmpty' },
            })
        ).toEqual([{ value: 3 }])
    })

    test.each([
        ['in', ['12'], ['Bo']],
        ['in', ['12', ''], ['Bo', 'Bombali', 'Kono']],
        ['notIn', ['12'], ['Kénéma', 'Bombali', 'Kono']],
        ['notIn', ['12', ''], ['Kénéma']],
    ])(
        '%s %j: rows without a value follow the "No value" key',
        (op, values, names) => {
            expect(keep('value', list(op, values))).toEqual(names)
        }
    )

    test('a condition matched on names is applied through the values it leaves out, so the map needs no names', () => {
        const filter = {
            ...condition('text', 'contains', ['Bo District']),
            excludedByCondition: ['Kénéma', 'Kono'],
        }
        expect(keep('name', filter)).toEqual(['Bo', 'Bombali'])
    })

    test('a negative condition matched on names keeps the rows without a value', () => {
        const filter = {
            ...condition('text', 'notContains', ['Bo District']),
            excludedByCondition: ['Bo'],
        }
        expect(
            filterData([{ ou: 'Bo' }, { ou: 'Kono' }, { ou: null }], {
                ou: filter,
            })
        ).toEqual([{ ou: 'Kono' }, { ou: null }])
    })

    test.each([
        ['an incomplete Between', condition('number', 'between', [4, ''])],
        ['"Find in list"', condition('text', 'find', ['bo'])],
        ['an unknown operator', condition('text', 'gt', ['bo'])],
    ])('%s is no condition', (_, filter) => {
        expect(keep('value', filter)).toHaveLength(4)
    })

    test('combines the filters of several columns', () => {
        expect(
            filterData(rows, {
                name: condition('text', 'contains', ['bo']),
                value: condition('number', 'gt', [1]),
            }).map((row) => row.name)
        ).toEqual(['Bo'])
    })

    test('filters GeoJSON features on their properties', () => {
        const features = rows.map((properties) => ({ properties }))
        expect(
            filterData(features, { value: condition('number', 'lt', [5]) })
        ).toEqual([features[1]])
    })
})

describe('filterData on a column whose cells round their numbers', () => {
    const rows = [{ mean: 0.1601 }, { mean: 0.1449 }, { mean: null }]
    const keep = (filter) => filterData(rows, { mean: filter })

    test('a condition compares the number as the cell shows it', () => {
        const equal = { type: 'number', operator: 'eq', value: '0.16' }
        expect(keep(equal)).toEqual([])
        expect(keep({ ...equal, decimals: 2 })).toEqual([rows[0]])
    })

    test('a value picked in the list matches the numbers that show as it', () => {
        expect(
            keep({
                type: 'number',
                operator: 'notIn',
                values: ['0.16'],
                decimals: 2,
            })
        ).toEqual([rows[1], rows[2]])
    })

    test.each([
        { type: 'number', operator: 'gt', value: '0.1', decimals: 2 },
        { type: 'number', operator: 'in', values: ['0.16'], decimals: 2 },
    ])('the stored filter keeps the number of decimals: %j', (filter) => {
        expect(normalizeFilter(filter)).toEqual(filter)
    })
})

describe('column filter helpers', () => {
    test.each([
        [null, ''],
        [undefined, ''],
        ['  ', ''],
        [Number.NaN, ''],
        [0, '0'],
        ['Bo', 'Bo'],
    ])('toFilterKey(%j) is %j', (value, key) => {
        expect(toFilterKey(value)).toBe(key)
    })

    test.each([
        [undefined, true],
        [{ type: 'text', operator: 'contains', value: ' ' }, true],
        [{ type: 'text', operator: 'contains', value: 'bo' }, false],
        [{ type: 'text', operator: 'find', value: 'bo' }, true],
        [{ type: 'number', operator: 'between', value: 1, value2: '' }, true],
        [{ type: 'number', operator: 'in', values: [] }, true],
        [{ type: 'number', operator: 'in', values: [''] }, false],
        [{ type: 'number', operator: 'notIn' }, true],
        [{ type: 'text', operator: 'empty' }, false],
        [{ type: 'text', operator: 'notEmpty', value: 'bo' }, false],
    ])('isEmptyFilter(%j) is %s', (filter, isEmpty) => {
        expect(isEmptyFilter(filter)).toBe(isEmpty)
    })

    const between = (type, value, value2) => ({
        type,
        operator: 'between',
        value,
        value2,
    })

    test.each([
        [{ type: 'number', operator: 'gt', value: 'abc' }, 'Enter a number'],
        [between('number', 1, ''), 'Fill in both values'],
        [
            between('number', 5, 1),
            'The second number must be greater than the first',
        ],
        [between('number', 5, 5), null],
        [{ type: 'text', operator: 'contains', value: '' }, null],
        // Values left from another operator, which the chosen one doesn't show
        [{ type: 'number', operator: 'gt', value: '5', value2: 'abc' }, null],
        [{ type: 'number', operator: 'empty', value: 'abc' }, null],
        [{ type: 'number', operator: 'in', values: ['5'], value: 'abc' }, null],
    ])('getFilterError(%j) is %j', (filter, error) => {
        expect(getFilterError(filter)).toBe(error)
    })

    test.each([
        [between('number', '', 4), false],
        [{ type: 'number', operator: 'gt', value: 'abc' }, true],
    ])(
        'getFilterMessage(%j): a missing value is a hint, not an error',
        (filter, isError) => {
            expect(getFilterMessage(filter).isError).toBe(isError)
        }
    )

    test('getConditionTest has no test for the list and empty operators', () => {
        expect(
            getConditionTest({ type: 'text', operator: 'in', value: 'bo' })
        ).toBeNull()
        expect(
            getConditionTest({ type: 'text', operator: 'empty', value: 'bo' })
        ).toBeNull()
    })

    test('getConditionTest tests one value, or is null without a condition', () => {
        const test = getConditionTest({
            type: 'text',
            operator: 'startsWith',
            value: 'kén',
        })
        expect(test('Kenema')).toBe(true)
        expect(test('Bo')).toBe(false)
        expect(
            getConditionTest({ type: 'text', operator: 'contains' })
        ).toBeNull()
        expect(getConditionTest({ type: 'text', operator: 'find' })).toBeNull()
    })

    test('drafts that filter the same rows are the same filter', () => {
        expect(
            isSameFilter(
                { type: 'text', operator: 'in', values: ['b', 'a'] },
                { type: 'text', operator: 'in', values: ['a', 'b'] }
            )
        ).toBe(true)
        expect(
            isSameFilter(
                { type: 'number', operator: 'gt', value: 5, values: ['1'] },
                { type: 'number', operator: 'gt', value: '5' }
            )
        ).toBe(true)
        expect(
            isSameFilter(
                { type: 'text', operator: 'empty', value: 'bo' },
                { type: 'text', operator: 'empty' }
            )
        ).toBe(true)
        expect(
            isSameFilter(
                { type: 'text', operator: 'in', values: ['a'] },
                { type: 'text', operator: 'notIn', values: ['a'] }
            )
        ).toBe(false)
        expect(
            isSameFilter(
                { type: 'text', operator: 'contains', value: '' },
                undefined
            )
        ).toBe(true)
        expect(
            isSameFilter(
                {
                    type: 'text',
                    operator: 'find',
                    value: 'bo',
                    excluded: ['x'],
                },
                { type: 'text', excluded: ['x'] }
            )
        ).toBe(true)
        expect(
            isSameFilter(
                { type: 'number', operator: 'gt', value: 5 },
                { type: 'number', operator: 'lt', value: 5 }
            )
        ).toBe(false)
    })
})
