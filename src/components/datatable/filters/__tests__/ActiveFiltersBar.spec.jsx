import { render, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_FILTER_CLEAR,
    DATA_FILTERS_CLEAR_ALL,
} from '../../../../constants/actionTypes.js'
import ActiveFiltersBar from '../ActiveFiltersBar.jsx'

jest.mock('../../../../hooks/useOptionSet.js', () => () => ({
    optionSet: null,
}))

const mockStore = configureMockStore()

const HEADERS = [
    {
        name: 'Org unit',
        dataKey: 'orgUnitOwn',
        type: 'string',
        renderer: 'renderorgunitname',
        filterView: 'values',
    },
    { name: 'Value', dataKey: 'rawValue', type: 'number' },
    { name: 'Event date', dataKey: 'eventdate', type: 'date' },
    { name: 'Time', dataKey: 'time', type: 'time' },
    { name: 'Name', dataKey: 'name', type: 'string' },
    { name: 'Icon', dataKey: 'icon', type: 'string', renderer: 'rendericon' },
]

const COLUMN = {
    rows: [
        { name: 'Bo', icon: 'https://dhis2/images/orgunitgroup/05.png' },
        { name: 'Kono', icon: 'unclassified', legend: 'Other' },
    ],
    filters: {},
    orgUnitIdToName: new Map([
        ['bo', 'Bo'],
        ['kono', 'Kono'],
        ['kenema', 'Kenema'],
    ]),
}

const renderBar = (filters) => {
    const store = mockStore({})
    const { container } = render(
        <Provider store={store}>
            <ActiveFiltersBar
                layerId="layer1"
                filters={filters}
                headers={HEADERS}
                column={COLUMN}
            />
        </Provider>
    )
    return { store, container }
}

const chipText = (dataKey) =>
    screen.getByTestId(`data-table-filter-chip-${dataKey}`).textContent

describe('ActiveFiltersBar', () => {
    test('shows nothing without filters', () => {
        const { container } = renderBar({})
        expect(container).toBeEmptyDOMElement()
    })

    const text = (operator, value) => ({ type: 'text', operator, value })
    const ordered = (type, operator, [value, value2]) => ({
        type,
        operator,
        value,
        value2,
    })

    test.each([
        ['name', text('contains', 'bo'), 'Name contains "bo"'],
        ['name', text('notContains', 'bo'), 'Name does not contain "bo"'],
        ['name', text('is', 'Bo'), 'Name is exactly "Bo"'],
        ['name', text('isNot', 'Bo'), 'Name is not "Bo"'],
        ['name', text('startsWith', 'bo'), 'Name starts with "bo"'],
        ['name', text('endsWith', 'ma'), 'Name ends with "ma"'],
        ['rawValue', ordered('number', 'gte', ['5']), 'Value ≥ 5'],
        ['rawValue', ordered('number', 'between', ['1', '5']), 'Value 1 – 5'],
        [
            'eventdate',
            ordered('date', 'on', ['2024-01-01']),
            'Event date is exactly 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'notOn', ['2024-01-01']),
            'Event date is not 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'after', ['2024-01-01']),
            'Event date after 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'onOrAfter', ['2024-01-01']),
            'Event date after or including 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'before', ['2024-01-01']),
            'Event date before 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'onOrBefore', ['2024-01-01']),
            'Event date before or including 2024-01-01',
        ],
        [
            'eventdate',
            ordered('date', 'between', ['2024-01-01', '2024-03-31']),
            'Event date 2024-01-01 – 2024-03-31',
        ],
        ['time', ordered('time', 'on', ['08:10']), 'Time is exactly 08:10'],
        [
            'time',
            ordered('time', 'betweenAcrossMidnight', ['22:00', '06:00']),
            'Time 22:00 – 06:00',
        ],
        ['name', { type: 'text', operator: 'empty' }, 'Name is empty'],
        ['name', { type: 'text', operator: 'notEmpty' }, 'Name is not empty'],
    ])('sums up a filter on %s in a chip: %j', (dataKey, filter, chip) => {
        renderBar({ [dataKey]: filter })
        expect(chipText(dataKey)).toBe(chip)
    })

    test('lists the picked values as the table cells show them, the first two then a count', () => {
        renderBar({
            orgUnitOwn: {
                type: 'text',
                operator: 'in',
                values: ['bo', 'kono'],
            },
            name: {
                type: 'text',
                operator: 'notIn',
                values: ['', 'Bo', 'Kono'],
            },
        })

        expect(chipText('orgUnitOwn')).toBe('Org unit is one of Bo, Kono')
        expect(chipText('name')).toBe('Name is not one of No value, Bo +1')
    })

    test('lists picked icons by their file name, and the unclassified dot by its class, as the value list does', () => {
        renderBar({
            icon: {
                type: 'text',
                operator: 'in',
                values: [
                    'https://dhis2/images/orgunitgroup/05.png',
                    'unclassified',
                ],
            },
        })

        expect(chipText('icon')).toBe('Icon is one of 05, Other')
    })

    test('removing a chip clears its column filter', () => {
        const { store } = renderBar({
            rawValue: { type: 'number', operator: 'gt', value: '5' },
        })
        expect(chipText('rawValue')).toBe('Value > 5')

        fireEvent.click(
            screen.getByTestId('data-table-filter-chip-rawValue-remove')
        )

        expect(store.getActions()).toEqual([
            { type: DATA_FILTER_CLEAR, layerId: 'layer1', fieldId: 'rawValue' },
        ])
    })

    test('clicking a chip opens its column filter', async () => {
        renderBar({ name: text('contains', 'bo') })

        fireEvent.click(screen.getByTestId('data-table-filter-chip-name'))

        expect(
            await screen.findByTestId('data-table-filter-popover')
        ).toBeInTheDocument()
        expect(
            screen.getByTestId('data-table-filter-value').querySelector('input')
        ).toHaveValue('bo')
    })

    test('clear all removes every filter of the layer', () => {
        const { store } = renderBar({
            name: { type: 'text', operator: 'empty' },
        })

        fireEvent.click(screen.getByTestId('data-table-filters-clear-all'))

        expect(store.getActions()).toEqual([
            { type: DATA_FILTERS_CLEAR_ALL, layerId: 'layer1' },
        ])
    })
})
