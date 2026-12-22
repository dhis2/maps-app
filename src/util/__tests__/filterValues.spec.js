import { ICON_UNCLASSIFIED, RENDERER_ICON } from '../../constants/dataTable.js'
import {
    countColumnValues,
    countKeptRows,
    countValuesHiddenByOtherFilters,
    getIconLabel,
    getListedValues,
    getRowsForColumn,
    listPickedFirst,
    searchValues,
    toAppliedFilter,
} from '../filterValues.js'

const ROWS = [
    { ou: 'ou1', value: 5, gender: 'F' },
    { ou: 'ou2', value: 12, gender: 'M' },
    { ou: 'ou1', value: null, gender: 'F' },
    { ou: 'ou3', value: 5, gender: '' },
]
const NAMES = { ou1: 'Bo', ou2: 'Bombali', ou3: 'Kenema' }

const orgUnits = (rows = ROWS) =>
    countColumnValues(rows, {
        header: { dataKey: 'ou', type: 'string' },
        getLabel: (value) => NAMES[value],
        byLabel: true,
    })

const numbers = (rows = ROWS) =>
    countColumnValues(rows, {
        header: { dataKey: 'value', type: 'number' },
        getLabel: String,
    })

const keys = (entries) => entries.map(({ key }) => key)

describe('countColumnValues', () => {
    test('counts each value by label where cells show names, with no "No value" when every row has one', () => {
        expect(orgUnits()).toEqual([
            { key: 'ou1', value: 'ou1', label: 'Bo', count: 2 },
            { key: 'ou2', value: 'ou2', label: 'Bombali', count: 1 },
            { key: 'ou3', value: 'ou3', label: 'Kenema', count: 1 },
        ])
    })

    test('orders numbers as numbers, missing values counted as "No value"', () => {
        expect(numbers().map(({ key, count }) => [key, count])).toEqual([
            ['', 1],
            ['5', 2],
            ['12', 1],
        ])
    })

    test('lists the numbers of a column whose cells round them as the cells show them', () => {
        const values = countColumnValues(
            [0.1601, 0.1649, 0.0781, null].map((mean) => ({ mean })),
            {
                header: { dataKey: 'mean', type: 'number', decimals: 2 },
                getLabel: String,
            }
        )
        expect(
            values.map(({ key, label, count }) => [key, label, count])
        ).toEqual([
            ['', '', 1],
            ['0.08', '0.08', 1],
            ['0.16', '0.16', 2],
        ])
    })

    test('orders text alphabetically whatever its case and accents', () => {
        const values = countColumnValues(
            ['Zone', 'apple', 'Évora', 'banana'].map((name) => ({ name })),
            { header: { dataKey: 'name', type: 'string' }, getLabel: String }
        )
        expect(values.map(({ key }) => key)).toEqual([
            'apple',
            'banana',
            'Évora',
            'Zone',
        ])
    })

    test('orders ranges by their bounds, not as text', () => {
        const values = countColumnValues(
            ['120 – 990', '0 – 30', '30 – 50'].map((range) => ({ range })),
            { header: { dataKey: 'range', type: 'string' }, getLabel: String }
        )
        expect(values.map(({ key }) => key)).toEqual([
            '0 – 30',
            '30 – 50',
            '120 – 990',
        ])
    })

    describe('columns showing the legend', () => {
        const LEGEND_ITEMS = [
            { name: 'Low', startValue: 0, endValue: 30, color: '#fee' },
            { name: 'High', startValue: 50, endValue: 90, color: '#f00' },
            { name: 'Medium', startValue: 30, endValue: 50, color: '#f88' },
        ]
        const CLASSED_ROWS = [
            { legend: 'Low', range: '0 – 30', color: '#fee' },
            { legend: 'Medium', range: '30 – 50', color: '#f88' },
            { legend: 'High', range: '50 – 90', color: '#f00' },
        ]
        const count = (dataKey, options) =>
            countColumnValues(CLASSED_ROWS, {
                header: { dataKey, type: 'string' },
                getLabel: String,
                legendItems: LEGEND_ITEMS,
                ...options,
            })

        test('lists Range in the legend’s order, highest class first as in the layer card', () => {
            expect(count('range').map(({ key }) => key)).toEqual([
                '50 – 90',
                '30 – 50',
                '0 – 30',
            ])
        })

        test('lists Legend in the legend’s order, each class with its color', () => {
            expect(
                count('legend').map(({ key, color }) => [key, color])
            ).toEqual([
                ['High', '#f00'],
                ['Medium', '#f88'],
                ['Low', '#fee'],
            ])
        })

        test('lists "No data" last, as the layer card does', () => {
            const values = countColumnValues(
                [{ legend: 'No data', color: '#ccc' }, ...CLASSED_ROWS],
                {
                    header: { dataKey: 'legend', type: 'string' },
                    getLabel: String,
                    legendItems: [
                        { name: 'No data', color: '#ccc', isNoData: true },
                        ...LEGEND_ITEMS,
                    ],
                }
            )
            expect(values.map(({ key }) => key)).toEqual([
                'High',
                'Medium',
                'Low',
                'No data',
            ])
        })

        test('lists Color and Icon in the group set’s order, values outside the legend last', () => {
            const values = countColumnValues(
                [
                    { legend: 'Hospital', group: 'Hospital', iconUrl: 'a.png' },
                    { iconUrl: 'z.png' },
                    { legend: 'Clinic', group: 'Clinic', iconUrl: 'b.png' },
                ],
                {
                    header: { dataKey: 'iconUrl', renderer: RENDERER_ICON },
                    getLabel: String,
                    legendItems: [{ name: 'Clinic' }, { name: 'Hospital' }],
                }
            )
            expect(values.map(({ key }) => key)).toEqual([
                'b.png',
                'a.png',
                'z.png',
            ])
        })

        test('lists the unclassified facilities with their dot where the legend puts them, those without coordinates under "No value"', () => {
            const values = countColumnValues(
                [
                    {
                        legend: 'Unclassified',
                        color: '#ccc',
                        icon: 'unclassified',
                    },
                    { legend: 'Clinic', icon: 'b.png' },
                    { name: 'Facility without coordinates' },
                ],
                {
                    header: { dataKey: 'icon', renderer: RENDERER_ICON },
                    getLabel: String,
                    legendItems: [
                        { name: 'Clinic' },
                        { name: 'Unclassified', isUnclassified: true },
                    ],
                }
            )
            expect(
                values.map(({ key, label, color }) => [key, label, color])
            ).toEqual([
                ['', '', undefined],
                ['b.png', 'b.png', undefined],
                ['unclassified', 'unclassified', '#ccc'],
            ])
        })

        describe('layers styled by a group set', () => {
            const GROUP_ROWS = [
                { legend: 'MCHP', group: 'MCHP', iconUrl: 'm.png' },
                { legend: 'Unclassified', color: '#ccc' },
                { legend: 'CHC', group: 'CHC', iconUrl: 'c.png' },
            ]
            const GROUP_ITEMS = [
                { name: 'MCHP', image: 'm.png' },
                { name: 'CHC', image: 'c.png' },
                { name: 'Unclassified', color: '#ccc' },
            ]
            const countGroups = (dataKey) =>
                countColumnValues(GROUP_ROWS, {
                    header: { dataKey, type: 'string' },
                    getLabel: String,
                    legendItems: GROUP_ITEMS,
                })

            test('lists Legend in the legend’s order, each class with its icon or color', () => {
                expect(
                    countGroups('legend').map(({ key, iconUrl, color }) => [
                        key,
                        iconUrl,
                        color,
                    ])
                ).toEqual([
                    ['MCHP', 'm.png', undefined],
                    ['CHC', 'c.png', undefined],
                    ['Unclassified', undefined, '#ccc'],
                ])
            })

            test('lists Group in the legend’s order, as Range for thematic layers', () => {
                expect(countGroups('group').map(({ key }) => key)).toEqual([
                    '',
                    'MCHP',
                    'CHC',
                ])
            })
        })

        test('lists automatic classes, named by their range, in the legend’s order by their color', () => {
            const values = countColumnValues(
                [
                    { legend: '0 – 30', color: '#fee' },
                    { legend: '50 – 90', color: '#f00' },
                    { legend: '30 – 50', color: '#f88' },
                ],
                {
                    header: { dataKey: 'legend', type: 'string' },
                    getLabel: String,
                    legendItems: LEGEND_ITEMS.map((item) => ({
                        ...item,
                        name: undefined,
                    })),
                }
            )
            expect(values.map(({ key }) => key)).toEqual([
                '50 – 90',
                '30 – 50',
                '0 – 30',
            ])
        })

        test.each([
            ['desc', ['High', 'Medium', 'Low', 'No data']],
            ['asc', ['No data', 'Low', 'Medium', 'High']],
        ])(
            'follows the table when it sorts the column %s',
            (sortDirection, expected) => {
                const values = countColumnValues(
                    [{ legend: 'No data', color: '#ccc' }, ...CLASSED_ROWS],
                    {
                        header: { dataKey: 'legend', type: 'string' },
                        getLabel: String,
                        legendItems: [
                            { name: 'No data', color: '#ccc', isNoData: true },
                            ...LEGEND_ITEMS,
                        ],
                        sorting: { sortField: 'legend', sortDirection },
                    }
                )
                expect(values.map(({ key }) => key)).toEqual(expected)
            }
        )
    })

    describe('columns with an option set', () => {
        const OPTIONS = ['Discharged', 'Died', 'Transferred', 'Absconded'].map(
            (name) => ({ name })
        )
        const DISCHARGE_ROWS = [
            'Other',
            'Absconded',
            '',
            'Died',
            'Discharged',
            'Died',
            'Abandoned',
        ].map((discharge) => ({ discharge }))
        const listDischarges = (sorting) =>
            countColumnValues(DISCHARGE_ROWS, {
                header: { dataKey: 'discharge', type: 'string' },
                getLabel: String,
                sorting,
                options: OPTIONS,
            }).map(({ key, count }) => `${key || 'No value'} ${count}`)

        test('lists the values in the order the options are set to, others after them alphabetically', () => {
            expect(listDischarges()).toEqual([
                'No value 1',
                'Discharged 1',
                'Died 2',
                'Absconded 1',
                'Abandoned 1',
                'Other 1',
            ])
        })

        test('lists the values in the rows’ order when the table is sorted by the column', () => {
            expect(
                listDischarges({
                    sortField: 'discharge',
                    sortDirection: 'desc',
                })
            ).toEqual([
                'No value 1',
                'Absconded 1',
                'Died 2',
                'Discharged 1',
                'Other 1',
                'Abandoned 1',
            ])
        })

        test('lists the values alphabetically until the option set has loaded', () => {
            const values = countColumnValues(DISCHARGE_ROWS, {
                header: { dataKey: 'discharge', type: 'string' },
                getLabel: String,
            })
            expect(keys(values)).toEqual([
                '',
                'Abandoned',
                'Absconded',
                'Died',
                'Discharged',
                'Other',
            ])
        })
    })

    test('lists the values of the column the table is sorted by in the rows’ order, "No value" first', () => {
        const values = countColumnValues(ROWS, {
            header: { dataKey: 'value', type: 'number' },
            getLabel: String,
            sorting: { sortField: 'value', sortDirection: 'desc' },
        })
        expect(values.map(({ key }) => key)).toEqual(['', '12', '5'])
    })

    test('keeps the default order when the table is sorted by another column', () => {
        const values = countColumnValues(ROWS, {
            header: { dataKey: 'value', type: 'number' },
            getLabel: String,
            sorting: { sortField: 'gender', sortDirection: 'desc' },
        })
        expect(values.map(({ key }) => key)).toEqual(['', '5', '12'])
    })
})

describe('getRowsForColumn', () => {
    test('applies the other columns’ filters only', () => {
        const filters = {
            gender: { type: 'text', operator: 'notIn', values: ['M'] },
            value: { type: 'number', operator: 'notIn', values: ['5'] },
        }
        expect(getRowsForColumn(ROWS, filters, 'value')).toEqual([
            ROWS[0],
            ROWS[2],
            ROWS[3],
        ])
    })
})

describe('countValuesHiddenByOtherFilters', () => {
    const otherFilters = {
        gender: { type: 'text', operator: 'notIn', values: ['F'] },
    }
    const shownRows = getRowsForColumn(ROWS, otherFilters, 'ou')

    test('counts the values only rows left out by the other filters have, not "No value"', () => {
        expect(
            countValuesHiddenByOtherFilters(orgUnits(), orgUnits(shownRows))
        ).toBe(1)
    })

    test('leaves out the picked values, which stay listed', () => {
        expect(
            countValuesHiddenByOtherFilters(orgUnits(), orgUnits(shownRows), [
                'ou1',
            ])
        ).toBe(0)
    })
})

describe('getListedValues', () => {
    const getLabel = (value) => `label of ${value}`

    test('lists the values the rows have, then the picked values no row has any more', () => {
        const listed = getListedValues(numbers(), ['12', '99'], {
            allValues: numbers(),
            getLabel,
        })
        expect(keys(listed)).toEqual(['', '5', '12', '99'])
        expect(listed.at(-1)).toMatchObject({ count: 0, isGone: true })
    })

    test('names a gone value as its cells did when other filters hide its rows', () => {
        const shownRows = ROWS.filter(({ ou }) => ou !== 'ou1')
        const listed = getListedValues(orgUnits(shownRows), ['ou1'], {
            allValues: orgUnits(),
            getLabel,
        })
        expect(listed.at(-1)).toEqual({
            key: 'ou1',
            value: 'ou1',
            label: 'Bo',
            count: 0,
            isGone: true,
        })
    })

    test('names a gone value no row has as a cell would, not by its id', () => {
        const listed = getListedValues(orgUnits(), ['ou9'], {
            allValues: orgUnits(),
            getLabel,
        })
        expect(listed.at(-1)).toMatchObject({
            key: 'ou9',
            label: 'label of ou9',
        })
    })

    test('lists a picked "No value" as gone once no row lacks a value', () => {
        const listed = getListedValues(orgUnits(), [''], {
            allValues: orgUnits(),
            getLabel,
        })
        expect(listed.at(-1)).toMatchObject({ key: '', isGone: true })
    })
})

describe('listPickedFirst', () => {
    test('lists "No value" first, then the picked values, then the others, each in their listed order', () => {
        expect(keys(listPickedFirst(numbers(), ['12']))).toEqual([
            '',
            '12',
            '5',
        ])
    })

    test('keeps a picked value no row has any more among the picked values', () => {
        const listed = getListedValues(orgUnits(), ['ou9', 'ou3'], {
            allValues: orgUnits(),
            getLabel: String,
        })
        expect(keys(listPickedFirst(listed, ['ou9', 'ou3']))).toEqual([
            'ou3',
            'ou9',
            'ou1',
            'ou2',
        ])
    })
})

describe('getIconLabel', () => {
    test('names an icon by its file name, without its folder or extension', () => {
        expect(
            getIconLabel('https://dhis2/images/orgunitgroup/05.png', 'Other')
        ).toBe('05')
    })

    test('names the dot of unclassified facilities by their class', () => {
        expect(getIconLabel(ICON_UNCLASSIFIED, 'Other')).toBe('Other')
    })
})

describe('searchValues', () => {
    test('keeps the values whose label holds the text, whatever its case and accents', () => {
        const values = countColumnValues([{ ou: 'Bô' }, { ou: 'Kenema' }], {
            header: { dataKey: 'ou', type: 'string' },
            getLabel: String,
        })
        expect(keys(searchValues(values, 'BO'))).toEqual(['Bô'])
    })

    test('finds "No value" by its name', () => {
        expect(keys(searchValues(numbers(), 'no val'))).toEqual([''])
    })

    test('keeps every value without a text', () => {
        expect(searchValues(numbers(), '  ')).toEqual(numbers())
    })
})

describe('countKeptRows', () => {
    const values = numbers()

    test.each([
        ['no filter', null, 4],
        [
            '"between", which leaves out rows without a value',
            { operator: 'between', value: '1', value2: '10' },
            2,
        ],
        [
            '"not equal to", which keeps them',
            { operator: 'neq', value: '5' },
            2,
        ],
        [
            '"is one of" with "No value"',
            { operator: 'in', values: ['', '12'] },
            2,
        ],
        ['"is not one of"', { operator: 'notIn', values: ['5'] }, 2],
        ['"is empty"', { operator: 'empty' }, 1],
    ])('counts the rows %s keeps', (_, filter, count) => {
        expect(
            countKeptRows(values, filter && { type: 'number', ...filter })
        ).toBe(count)
    })

    test('counts a condition on names through the values it leaves out', () => {
        const filter = {
            type: 'text',
            operator: 'contains',
            value: 'bo',
            excludedByCondition: ['ou3'],
        }
        expect(countKeptRows(orgUnits(), filter)).toBe(3)
    })
})

describe('toAppliedFilter', () => {
    const NUMBERS = { matchOnLabel: false, allValues: numbers() }
    const ORG_UNITS = { matchOnLabel: true, allValues: orgUnits() }
    const draft = (fields) => ({
        value: 'bo',
        value2: '',
        values: ['ou1'],
        ...fields,
    })

    test('keeps the decimals of a column whose cells round its numbers, with a condition or picked values', () => {
        expect(
            toAppliedFilter(
                draft({ type: 'number', operator: 'in', decimals: 2 }),
                NUMBERS
            )
        ).toEqual({
            type: 'number',
            operator: 'in',
            values: ['ou1'],
            decimals: 2,
        })
        expect(
            toAppliedFilter(
                draft({
                    type: 'number',
                    operator: 'gt',
                    value: '0.1',
                    decimals: 2,
                }),
                NUMBERS
            )
        ).toMatchObject({ operator: 'gt', decimals: 2 })
    })

    test('keeps only the picked values of the list operators', () => {
        expect(
            toAppliedFilter(
                draft({ type: 'text', operator: 'notIn' }),
                ORG_UNITS
            )
        ).toEqual({ type: 'text', operator: 'notIn', values: ['ou1'] })
    })

    test('keeps no value for the empty operators or an incomplete condition', () => {
        expect(
            toAppliedFilter(
                draft({ type: 'text', operator: 'empty' }),
                ORG_UNITS
            )
        ).toEqual({ type: 'text', operator: 'empty' })
        expect(
            toAppliedFilter(
                draft({ type: 'number', operator: 'between', value: '1' }),
                NUMBERS
            )
        ).toEqual({ type: 'number', operator: 'between' })
    })

    test('stores a condition on names as the values it leaves out, among all rows', () => {
        expect(
            toAppliedFilter(
                draft({ type: 'text', operator: 'contains' }),
                ORG_UNITS
            )
        ).toEqual({
            type: 'text',
            operator: 'contains',
            value: 'bo',
            value2: '',
            excludedByCondition: ['ou3'],
        })
    })

    test('keeps a condition on values as it is', () => {
        expect(
            toAppliedFilter(
                draft({ type: 'number', operator: 'gt', value: '6' }),
                NUMBERS
            )
        ).toEqual({ type: 'number', operator: 'gt', value: '6', value2: '' })
    })
})
