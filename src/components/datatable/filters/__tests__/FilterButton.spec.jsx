import { act, render, fireEvent, screen, within } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_FILTER_CLEAR,
    DATA_FILTER_SET,
} from '../../../../constants/actionTypes.js'
import { DIGIT_GROUP_SEPARATOR_COMMA } from '../../../../constants/settings.js'
import FilterButton from '../FilterButton.jsx'
import FilterPopover from '../FilterPopover.jsx'

jest.mock('../../../../hooks/useOptionSet.js', () => () => ({
    optionSet: null,
}))

const mockStore = configureMockStore()

const ROWS = [
    { id: 'a1', ou: 'ou1', gender: 'Female' },
    { id: 'b2', ou: 'ou2', gender: 'Male' },
    { id: 'c3', ou: 'ou1', gender: null },
]

const COLUMN = {
    rows: ROWS,
    filters: {},
    orgUnitIdToName: new Map([
        ['ou1', 'Bo'],
        ['ou2', 'Kenema'],
    ]),
}

// More than 10 values: the filter opens on its condition
const MANY_VALUES_COLUMN = {
    ...COLUMN,
    rows: Array.from({ length: 11 }, (_, i) => ({ id: `e${i}` })),
}

const ID_HEADER = { name: 'Event ID', dataKey: 'id', type: 'string' }

const renderButton = async (
    filter,
    {
        filterType = 'text',
        header = ID_HEADER,
        column = MANY_VALUES_COLUMN,
    } = {}
) => {
    const store = mockStore({})
    render(
        <Provider store={store}>
            <FilterButton
                layerId="layer1"
                header={header}
                filterType={filterType}
                column={column}
                filter={filter}
            />
        </Provider>
    )
    fireEvent.click(
        screen.getByTestId(`data-table-filter-button-${header.dataKey}`)
    )
    await screen.findByTestId('data-table-filter-popover')
    return store
}

const typeInto = (dataTest, text) =>
    fireEvent.change(screen.getByTestId(dataTest).querySelector('input'), {
        target: { value: text },
    })

const typeText = (text) => typeInto('data-table-filter-value', text)

const applyButton = () => screen.getByTestId('data-table-filter-apply')

const CONTAINS_BO = {
    type: 'text',
    operator: 'contains',
    value: 'bo',
    excluded: [''],
}

describe('FilterButton', () => {
    test('applies the typed text as a "Contains" condition, which leaves out the rows without a value', async () => {
        const store = await renderButton()

        typeText('bo')
        fireEvent.click(applyButton())

        expect(store.getActions()).toEqual([
            {
                type: DATA_FILTER_SET,
                layerId: 'layer1',
                fieldId: 'id',
                filter: CONTAINS_BO,
            },
        ])
        expect(
            screen.queryByTestId('data-table-filter-popover')
        ).not.toBeInTheDocument()
    })

    test('a text filter, which has no note, keeps no line for one', async () => {
        await renderButton(CONTAINS_BO)

        expect(
            screen.queryByTestId('data-table-filter-note')
        ).not.toBeInTheDocument()
    })

    test('cannot apply the filter the column already has', async () => {
        await renderButton(CONTAINS_BO)

        expect(applyButton()).toBeDisabled()

        typeText('ko')
        expect(applyButton()).not.toBeDisabled()
    })

    test('applying an emptied text clears the column filter', async () => {
        const store = await renderButton(CONTAINS_BO)

        typeText('')
        fireEvent.click(applyButton())

        expect(store.getActions()).toEqual([
            { type: DATA_FILTER_CLEAR, layerId: 'layer1', fieldId: 'id' },
        ])
    })

    test('keeps the values already unchecked in the column filter', async () => {
        const store = await renderButton({ ...CONTAINS_BO, excluded: ['x'] })

        typeText('ko')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter.excluded).toEqual(['x'])
    })

    test('clears the column filter', async () => {
        const store = await renderButton(CONTAINS_BO)

        fireEvent.click(screen.getByTestId('data-table-filter-clear'))

        expect(store.getActions()).toEqual([
            { type: DATA_FILTER_CLEAR, layerId: 'layer1', fieldId: 'id' },
        ])
    })
})

describe('FilterButton on a number column', () => {
    const NUMBER_COLUMN = {
        filterType: 'number',
        header: { name: 'Event ID', dataKey: 'id', type: 'number' },
    }
    const range = (value, value2) => ({
        type: 'number',
        operator: 'between',
        value,
        value2,
        excluded: [''],
    })

    test('a column whose cells round its numbers stores their decimals with the filter, for the map', async () => {
        const store = await renderButton(undefined, {
            filterType: 'number',
            header: {
                name: 'Mean',
                dataKey: 'id',
                type: 'number',
                decimals: 2,
            },
            column: {
                ...COLUMN,
                rows: Array.from({ length: 11 }, (_, i) => ({ id: i / 10 })),
            },
        })

        typeInto('data-table-filter-value', '0.1')
        typeInto('data-table-filter-value2', '0.2')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toMatchObject({ decimals: 2 })
    })

    test('applies the two typed numbers as a "Between" condition', async () => {
        const store = await renderButton(undefined, NUMBER_COLUMN)

        typeInto('data-table-filter-value', '1')
        typeInto('data-table-filter-value2', '5')
        fireEvent.click(applyButton())

        expect(store.getActions()).toEqual([
            {
                type: DATA_FILTER_SET,
                layerId: 'layer1',
                fieldId: 'id',
                filter: range('1', '5'),
            },
        ])
    })

    const value2Input = () =>
        screen.getByTestId('data-table-filter-value2').querySelector('input')
    const REVERSED = 'The second number must be greater than the first'

    test('keeps the line of the note from the start, so the popover does not grow when a note shows', async () => {
        await renderButton(range('1', '5'), NUMBER_COLUMN)

        const note = screen.getByTestId('data-table-filter-note')
        expect(note).toHaveTextContent(/^\s*$/)

        typeInto('data-table-filter-value2', '')
        expect(note).toHaveTextContent('Fill in both values')
    })

    test('"Between" needs both numbers before it can be applied, said as a hint while typing', async () => {
        await renderButton(range('1', '5'), NUMBER_COLUMN)

        typeInto('data-table-filter-value2', '')

        expect(applyButton()).toBeDisabled()
        expect(screen.getByText('Fill in both values')).not.toHaveClass('error')
        expect(value2Input()).not.toHaveClass('error')
    })

    test('numbers in reverse order show why they cannot be applied once the user leaves the field', async () => {
        await renderButton(range('1', '5'), NUMBER_COLUMN)

        typeInto('data-table-filter-value2', '0')
        expect(applyButton()).toBeDisabled()
        expect(screen.queryByText(REVERSED)).not.toBeInTheDocument()

        fireEvent.blur(value2Input())
        expect(screen.getByText(REVERSED)).toHaveClass('error')
        expect(value2Input()).toHaveClass('error')
    })

    test('the error hides while the user types again, and stays away once fixed', async () => {
        await renderButton(range('1', '5'), NUMBER_COLUMN)

        typeInto('data-table-filter-value2', '0')
        fireEvent.blur(value2Input())
        typeInto('data-table-filter-value2', '')
        typeInto('data-table-filter-value2', '3')
        expect(screen.queryByText(REVERSED)).not.toBeInTheDocument()

        typeInto('data-table-filter-value2', '6')
        fireEvent.blur(value2Input())
        expect(screen.queryByText(REVERSED)).not.toBeInTheDocument()
        expect(applyButton()).toBeEnabled()
    })

    test('Enter shows the error without leaving the field', async () => {
        await renderButton(range('1', '5'), NUMBER_COLUMN)

        typeInto('data-table-filter-value2', '0')
        fireEvent.keyDown(value2Input(), { key: 'Enter' })

        expect(screen.getByText(REVERSED)).toBeInTheDocument()
    })
})

describe('FilterButton value list', () => {
    const OU_HEADER = {
        name: 'Org unit',
        dataKey: 'ou',
        type: 'string',
        renderer: 'renderorgunitname',
    }
    const GENDER_HEADER = { name: 'Gender', dataKey: 'gender', type: 'string' }
    const FEW_VALUES = { column: COLUMN }

    const listItems = () => [
        ...screen
            .getByTestId('data-table-filter-values-list')
            .querySelectorAll('li'),
    ]
    const checkbox = (label) =>
        listItems()
            .find((li) => li.textContent.startsWith(label))
            .querySelector('input')

    test('a column with up to 10 values opens on its list, its condition behind a link', async () => {
        await renderButton(undefined, { header: OU_HEADER, ...FEW_VALUES })

        expect(
            screen.getByTestId('data-table-filter-values-list')
        ).toBeInTheDocument()
        expect(
            screen.queryByTestId('data-table-filter-value')
        ).not.toBeInTheDocument()

        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        expect(
            screen.getByTestId('data-table-filter-value')
        ).toBeInTheDocument()
    })

    test('a column with more than 10 values opens on its condition, its list behind a link', async () => {
        await renderButton()

        expect(
            screen.queryByTestId('data-table-filter-values-list')
        ).not.toBeInTheDocument()
        fireEvent.click(screen.getByTestId('data-table-filter-pick-values'))
        expect(
            screen.getByTestId('data-table-filter-values-list')
        ).toBeInTheDocument()
    })

    test('choosing "Find in list" opens the list it searches, which stays open on another condition', async () => {
        await renderButton()
        const chooseCondition = async (label) => {
            fireEvent.click(
                within(
                    screen.getByTestId('data-table-filter-operator')
                ).getByTestId('dhis2-uicore-select-input')
            )
            const options = await screen.findAllByTestId(
                'dhis2-uicore-singleselectoption'
            )
            fireEvent.click(
                options.find((option) => option.textContent === label)
            )
        }

        await chooseCondition('Find in list')
        expect(
            screen.getByTestId('data-table-filter-values-list')
        ).toBeInTheDocument()

        await chooseCondition('Contains')
        expect(
            screen.getByTestId('data-table-filter-values-list')
        ).toBeInTheDocument()
    })

    test('counts the values the list shows out of the column’s values, "No value" not being one', async () => {
        await renderButton(undefined, { header: OU_HEADER, ...FEW_VALUES })
        const count = () =>
            screen.getByTestId('data-table-filter-values-count').textContent

        // Tests load no translations: plurals read singular
        expect(count()).toMatch(/^2 values?$/)
        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        typeText('ken')
        expect(count()).toMatch(/^1 of 2 values?$/)
    })

    test('says how many values only rows hidden by other filters have, so a short list isn’t read as all there is', async () => {
        await renderButton(undefined, {
            header: GENDER_HEADER,
            column: {
                ...COLUMN,
                filters: { ou: { type: 'text', excluded: ['ou2'] } },
            },
        })

        expect(listItems().map((li) => li.textContent)).not.toContain('Male1')
        // Tests load no translations: plurals read singular
        expect(
            screen.getByTestId('data-table-filter-values-hidden')
        ).toHaveTextContent('1 value hidden by other filters')
    })

    test('a long list shows its first 100 values, its counts grouped as the instance groups digits', async () => {
        await renderButton(undefined, {
            column: {
                ...COLUMN,
                rows: Array.from({ length: 1200 }, (_, i) => ({ id: `e${i}` })),
                keyAnalysisDigitGroupSeparator: DIGIT_GROUP_SEPARATOR_COMMA,
            },
        })
        fireEvent.click(screen.getByTestId('data-table-filter-pick-values'))

        expect(
            screen.getByTestId('data-table-filter-values-count')
        ).toHaveTextContent(/^100 of 1,200 values?$/)
        expect(
            screen.getByText('Set a condition to reach the other values.')
        ).toBeInTheDocument()
        expect(
            screen.getByTestId('data-table-filter-preview')
        ).toHaveTextContent('1,200 of 1,200 rows')
    })

    test('groups the digits of each value’s row count as the instance does', async () => {
        await renderButton(undefined, {
            header: GENDER_HEADER,
            column: {
                ...COLUMN,
                rows: Array.from({ length: 1200 }, () => ({ gender: 'F' })),
                keyAnalysisDigitGroupSeparator: DIGIT_GROUP_SEPARATOR_COMMA,
            },
        })

        expect(listItems().map((li) => li.textContent)).toContain('F1,200')
    })

    test('lists the values by the names the cells show, with their row count and "No value"', async () => {
        await renderButton(undefined, { header: OU_HEADER, ...FEW_VALUES })

        expect(listItems().map((li) => li.textContent)).toEqual([
            'No value0',
            'Bo2',
            'Kenema1',
        ])
    })

    test('applies the unchecked values, and shows the rows it keeps', async () => {
        const store = await renderButton(undefined, {
            header: OU_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(checkbox('Kenema'))
        expect(
            screen.getByTestId('data-table-filter-preview')
        ).toHaveTextContent('2 of 3 rows')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            excluded: ['ou2'],
        })
    })

    test('a condition on a column showing names is applied through the values it leaves out', async () => {
        const store = await renderButton(undefined, {
            header: OU_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        typeText('ken')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'contains',
            value: 'ken',
            excluded: [''],
            excludedByCondition: ['ou1'],
        })
    })

    test('with a condition, "Select all" and "Deselect all" leave "No value" as the condition set it', async () => {
        const store = await renderButton(undefined, {
            header: GENDER_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        typeText('fem')
        fireEvent.click(screen.getByText('Deselect all'))
        expect(checkbox('Female')).not.toBeChecked()
        fireEvent.click(screen.getByText('Select all'))
        expect(checkbox('Female')).toBeChecked()
        expect(checkbox('No value')).not.toBeChecked()

        fireEvent.click(applyButton())
        expect(store.getActions()[0].filter.excluded).toEqual([''])
    })

    test('checking "No value" back keeps the rows without a value despite the condition', async () => {
        const store = await renderButton(undefined, {
            header: GENDER_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        typeText('fem')
        fireEvent.click(checkbox('No value'))
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter.excluded).toEqual([])
    })
})

describe('FilterButton on date and time columns', () => {
    const DATE_COLUMN = {
        filterType: 'date',
        header: { name: 'Event date', dataKey: 'id', type: 'date' },
    }

    test('picks dates with the app’s date picker, Escape closing the calendar only', async () => {
        await renderButton(undefined, DATE_COLUMN)
        const input = screen
            .getByTestId('data-table-filter-value')
            .querySelector('input')

        expect(input).toHaveAttribute('placeholder', 'yyyy-mm-dd')
        fireEvent.focus(input)
        expect(screen.getByTestId('calendar')).toBeInTheDocument()

        fireEvent.keyDown(input, { key: 'Escape' })
        expect(screen.queryByTestId('calendar')).not.toBeInTheDocument()
        expect(
            screen.getByTestId('data-table-filter-popover')
        ).toBeInTheDocument()

        fireEvent.keyDown(input, { key: 'Escape' })
        expect(
            screen.queryByTestId('data-table-filter-popover')
        ).not.toBeInTheDocument()
    })

    test('formats typed dates as yyyy-mm-dd, like the layer dialogs', async () => {
        await renderButton(undefined, DATE_COLUMN)
        const input = screen
            .getByTestId('data-table-filter-value')
            .querySelector('input')

        typeInto('data-table-filter-value', '20250115')
        expect(input).toHaveValue('2025-01-15')

        typeInto('data-table-filter-value', '2025-13')
        expect(input).toHaveValue('2025-12')

        typeInto('data-table-filter-value', '2025-12-')
        fireEvent.blur(input)
        expect(input).toHaveValue('2025-12')
    })

    test('applies a date range from the two date inputs', async () => {
        const store = await renderButton(undefined, DATE_COLUMN)

        typeInto('data-table-filter-value', '2025-01-01')
        typeInto('data-table-filter-value2', '2025-03-31')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'date',
            operator: 'between',
            value: '2025-01-01',
            value2: '2025-03-31',
            excluded: [''],
        })
    })

    test('dates typed in part cannot be applied, said as a hint', async () => {
        await renderButton(undefined, DATE_COLUMN)

        typeInto('data-table-filter-value', '11')
        typeInto('data-table-filter-value2', '9911-11')
        fireEvent.blur(
            screen
                .getByTestId('data-table-filter-value2')
                .querySelector('input')
        )

        expect(applyButton()).toBeDisabled()
        expect(
            screen.getByText('Enter a full date, yyyy-mm-dd')
        ).not.toHaveClass('error')
    })

    test('dates in reverse order show why they cannot be applied', async () => {
        await renderButton(undefined, DATE_COLUMN)

        typeInto('data-table-filter-value', '2025-03-31')
        typeInto('data-table-filter-value2', '2025-01-01')
        fireEvent.blur(
            screen
                .getByTestId('data-table-filter-value2')
                .querySelector('input')
        )

        expect(applyButton()).toBeDisabled()
        expect(
            screen.getByText('The end date must be after the start date')
        ).toBeInTheDocument()
    })

    const TIME_COLUMN = {
        filterType: 'time',
        header: { name: 'Time', dataKey: 'id', type: 'time' },
    }

    test('a time column offers Between, Between across midnight, At, Before and After, At taking one time', async () => {
        const store = await renderButton(
            { type: 'time', operator: 'on', value: '08:10', excluded: [''] },
            TIME_COLUMN
        )
        const input = screen
            .getByTestId('data-table-filter-value')
            .querySelector('input')

        expect(
            screen.queryByTestId('data-table-filter-value2')
        ).not.toBeInTheDocument()
        fireEvent.click(
            within(
                screen.getByTestId('data-table-filter-operator')
            ).getByTestId('dhis2-uicore-select-input')
        )
        const options = await screen.findAllByTestId(
            'dhis2-uicore-singleselectoption'
        )
        expect(options.map((option) => option.textContent)).toEqual([
            'Between',
            'Between, across midnight',
            'At',
            'Before',
            'After',
        ])
        fireEvent.click(options[2])

        typeInto('data-table-filter-value', '930')
        fireEvent.blur(input)
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toMatchObject({
            type: 'time',
            operator: 'on',
            value: '09:30',
        })
    })

    test('Between, across midnight takes a start time after the end time', async () => {
        const store = await renderButton(
            {
                type: 'time',
                operator: 'betweenAcrossMidnight',
                value: '06:00',
                value2: '22:00',
                excluded: [''],
            },
            TIME_COLUMN
        )
        const input = screen
            .getByTestId('data-table-filter-value2')
            .querySelector('input')
        fireEvent.blur(input)

        expect(applyButton()).toBeDisabled()
        expect(
            screen.getByText('The end time must be before the start time')
        ).toBeInTheDocument()

        typeInto('data-table-filter-value', '2200')
        typeInto('data-table-filter-value2', '0600')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toMatchObject({
            type: 'time',
            operator: 'betweenAcrossMidnight',
            value: '22:00',
            value2: '06:00',
        })
    })

    test('Enter on an unfinished time reads it as completed: 2 after 18:00 is reversed, not applied', async () => {
        const store = await renderButton(undefined, TIME_COLUMN)

        typeInto('data-table-filter-value', '1800')
        typeInto('data-table-filter-value2', '2')
        const input = screen
            .getByTestId('data-table-filter-value2')
            .querySelector('input')
        fireEvent.keyDown(input, { key: 'Enter' })
        fireEvent.submit(input)

        expect(store.getActions()).toEqual([])
        expect(applyButton()).toBeDisabled()
        expect(
            screen.getByText('The end time must be after the start time')
        ).toBeInTheDocument()
    })

    test('a time column takes 24-hour times, completed when leaving the field', async () => {
        const store = await renderButton(undefined, TIME_COLUMN)
        const input = screen
            .getByTestId('data-table-filter-value')
            .querySelector('input')

        expect(input).toHaveAttribute('type', 'text')
        expect(input).toHaveAttribute('placeholder', 'hh:mm')

        typeInto('data-table-filter-value', '2575')
        expect(input).toHaveValue('23:59')

        typeInto('data-table-filter-value', '9')
        fireEvent.blur(input)
        expect(input).toHaveValue('09:00')

        typeInto('data-table-filter-value2', '1730')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toMatchObject({
            type: 'time',
            operator: 'between',
            value: '09:00',
            value2: '17:30',
        })
    })
})

describe('FilterButton while its condition cannot be applied', () => {
    // 6 dates and a row without one: the filter opens on its list
    const DATES_COLUMN = {
        filterType: 'date',
        header: { name: 'Visit date', dataKey: 'date', type: 'date' },
        column: {
            ...COLUMN,
            rows: [
                '1992-03-20',
                '1992-08-28',
                '1992-11-12',
                '1993-05-20',
                '1993-05-21',
                '1994-01-02',
                '1994-01-02',
                null,
            ].map((date) => ({ date })),
        },
    }
    const listed = () =>
        [
            ...screen
                .getByTestId('data-table-filter-values-list')
                .querySelectorAll('li'),
        ].map((li) => li.textContent)
    const preview = () => screen.getByTestId('data-table-filter-preview')
    const openWithCondition = async () => {
        const store = await renderButton(undefined, DATES_COLUMN)
        fireEvent.click(screen.getByTestId('data-table-filter-add-condition'))
        return store
    }

    test('an unfinished date leaves the list whole, and the count follows the picked values', async () => {
        await openWithCondition()

        typeInto('data-table-filter-value', '11')
        typeInto('data-table-filter-value2', '9911-11')

        expect(listed()).toHaveLength(7)
        expect(preview()).toHaveTextContent('7 of 8 rows')
        expect(applyButton()).toBeDisabled()

        fireEvent.click(
            [
                ...screen
                    .getByTestId('data-table-filter-values-list')
                    .querySelectorAll('li'),
            ]
                .find((li) => li.textContent.startsWith('1992-03-20'))
                .querySelector('input')
        )
        expect(preview()).toHaveTextContent('6 of 8 rows')
        expect(applyButton()).toBeDisabled()
    })

    test('a complete range narrows the list and the count', async () => {
        await openWithCondition()

        typeInto('data-table-filter-value', '1992-01-01')
        typeInto('data-table-filter-value2', '1993-01-01')

        expect(listed()).toHaveLength(4)
        expect(preview()).toHaveTextContent('3 of 8 rows')
        expect(applyButton()).toBeEnabled()
    })

    test('reversed dates leave the list whole and keep the count, the error waiting for the field to be left', async () => {
        await openWithCondition()

        typeInto('data-table-filter-value', '1993-01-01')
        typeInto('data-table-filter-value2', '1991-01-01')

        expect(listed()).toHaveLength(7)
        expect(preview()).toHaveTextContent('7 of 8 rows')
        expect(applyButton()).toBeDisabled()
        expect(
            screen.queryByText('The end date must be after the start date')
        ).not.toBeInTheDocument()
    })
})

describe('FilterButton on an icon column', () => {
    const ICON_HEADER = {
        name: 'Icon',
        dataKey: 'icon',
        type: 'string',
        renderer: 'rendericon',
    }
    const ICON_COLUMN = {
        ...COLUMN,
        rows: [
            { icon: 'https://dhis2/images/orgunitgroup/05.png' },
            { icon: 'https://dhis2/images/orgunitgroup/14.png' },
            { legend: 'Unclassified', color: '#cccccc', icon: 'unclassified' },
            { name: 'Facility without coordinates' },
        ],
    }

    test('lists the icons by their file name, the unclassified facilities by their class, those without coordinates under "No value"', async () => {
        await renderButton(undefined, {
            header: ICON_HEADER,
            column: ICON_COLUMN,
        })

        const labels = [
            ...screen
                .getByTestId('data-table-filter-values-list')
                .querySelectorAll('li'),
        ].map((li) => li.textContent)
        expect(labels).toEqual(['No value1', '051', '141', 'Unclassified1'])
        expect(
            screen.getByTestId('data-table-filter-add-condition')
        ).toBeInTheDocument()
    })
})

describe('FilterButton popover', () => {
    test('one Escape closes the filter once', async () => {
        const onClose = jest.fn()
        const anchor = document.createElement('button')
        document.body.appendChild(anchor)
        render(
            <Provider store={mockStore({})}>
                <FilterPopover
                    anchorRef={{ current: anchor }}
                    layerId="layer1"
                    header={ID_HEADER}
                    filterType="text"
                    column={MANY_VALUES_COLUMN}
                    onClose={onClose}
                />
            </Provider>
        )
        await screen.findByTestId('data-table-filter-popover')

        fireEvent.keyDown(window, { key: 'Escape', keyCode: 27 })

        expect(onClose).toHaveBeenCalledTimes(1)
        anchor.remove()
    })

    test('closes on Escape without applying the draft', async () => {
        const store = await renderButton()

        typeText('bo')
        fireEvent.keyDown(window, { key: 'Escape' })

        expect(
            screen.queryByTestId('data-table-filter-popover')
        ).not.toBeInTheDocument()
        expect(store.getActions()).toEqual([])
    })

    // As browsers send it: the UI library's select reads keyCode
    const ESCAPE = { key: 'Escape', keyCode: 27 }

    test('Escape closes the open condition menu first, then the filter', async () => {
        await renderButton()
        const select = within(
            screen.getByTestId('data-table-filter-operator')
        ).getByTestId('dhis2-uicore-select-input')

        fireEvent.click(select)
        expect(
            await screen.findAllByTestId('dhis2-uicore-singleselectoption')
        ).not.toHaveLength(0)

        fireEvent.keyDown(select, ESCAPE)
        expect(
            screen.queryAllByTestId('dhis2-uicore-singleselectoption')
        ).toHaveLength(0)
        expect(
            screen.getByTestId('data-table-filter-popover')
        ).toBeInTheDocument()

        fireEvent.keyDown(select, ESCAPE)
        expect(
            screen.queryByTestId('data-table-filter-popover')
        ).not.toBeInTheDocument()
    })
})

describe('FilterButton tooltip', () => {
    afterEach(() => jest.useRealTimers())

    test('names a column with slashes and ampersands as it is, not as HTML entities', async () => {
        const name = 'Malaria/RDT & ANC'
        await renderButton(undefined, { header: { ...ID_HEADER, name } })

        expect(
            screen.getByRole('button', { name: `Filter by ${name}` })
        ).toBeInTheDocument()
        expect(
            screen.getByRole('form', { name: `Filter by ${name}` })
        ).toBeInTheDocument()
    })

    test('hides its tooltip while the popover is open, so it never covers the popover', () => {
        jest.useFakeTimers()
        render(
            <Provider store={mockStore({})}>
                <FilterButton
                    layerId="layer1"
                    header={ID_HEADER}
                    filterType="text"
                    column={COLUMN}
                />
            </Provider>
        )
        const button = screen.getByTestId('data-table-filter-button-id')
        const tooltip = () => document.querySelector('.topTooltipContent')

        fireEvent.mouseOver(button)
        act(() => jest.advanceTimersByTime(300))
        expect(tooltip()).toHaveTextContent('Filter by Event ID')

        fireEvent.click(button)
        expect(tooltip()).toBeNull()
    })
})
