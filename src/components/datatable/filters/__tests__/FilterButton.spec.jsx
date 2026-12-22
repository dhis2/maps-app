import { act, render, fireEvent, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_FILTER_CLEAR,
    DATA_FILTER_SET,
} from '../../../../constants/actionTypes.js'
import { DIGIT_GROUP_SEPARATOR_COMMA } from '../../../../constants/settings.js'
import useOptionSet from '../../../../hooks/useOptionSet.js'
import FilterButton from '../FilterButton.jsx'
import FilterPopover from '../FilterPopover.jsx'

jest.mock('../../../../hooks/useOptionSet.js', () => ({
    __esModule: true,
    default: jest.fn(),
}))

const mockStore = configureMockStore()

beforeEach(() => {
    useOptionSet.mockReturnValue({ optionSet: null })
})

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

// More than 8 values: its list has a search box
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

// Date inputs are comboboxes too; only the operator select is labelled by the title
const operatorSelect = () =>
    document.querySelector('[role="combobox"][aria-labelledby]')

const valueInput = () =>
    screen.getByTestId('data-table-filter-value').querySelector('input')

// The menu places itself after the click, so the test waits for it
const openOperatorMenu = async () => {
    fireEvent.click(operatorSelect())
    await screen.findAllByRole('option')
}

const chooseOperator = async (label) => {
    await openOperatorMenu()
    fireEvent.click(screen.getByRole('option', { name: label }))
}

const CONTAINS_BO = {
    type: 'text',
    operator: 'contains',
    value: 'bo',
}

describe('FilterButton', () => {
    test('applies the typed text as a "contains" condition', async () => {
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

    test('offers the text operators, then the list operators and the empty operators', async () => {
        await renderButton()

        await openOperatorMenu()

        expect(
            screen.getAllByRole('option').map((option) => option.textContent)
        ).toEqual([
            'contains',
            'does not contain',
            'exactly',
            'is not',
            'starts with',
            'ends with',
            'is one of',
            'is not one of',
            'is empty',
            'is not empty',
        ])
        fireEvent.click(screen.getByRole('option', { name: 'contains' }))
    })

    test('applies "is empty" without a value, and says which rows it keeps', async () => {
        const store = await renderButton()

        await chooseOperator('is empty')

        expect(
            screen.queryByTestId('data-table-filter-value')
        ).not.toBeInTheDocument()
        expect(
            screen.getByTestId('data-table-filter-empty-hint')
        ).toHaveTextContent('Keeps the rows with no value.')

        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'empty',
        })
    })

    test('applies only what the chosen operator uses', async () => {
        const store = await renderButton(CONTAINS_BO)

        await chooseOperator('is not empty')
        expect(
            screen.getByTestId('data-table-filter-empty-hint')
        ).toHaveTextContent('Leaves out the rows with no value.')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'notEmpty',
        })
    })

    test('keeps the typed text when the operator changes back and forth', async () => {
        await renderButton(CONTAINS_BO)

        await chooseOperator('is empty')
        await chooseOperator('ends with')

        expect(valueInput()).toHaveValue('bo')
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

    test('applies the two typed numbers as a "between" condition', async () => {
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

    test('"between" needs both numbers before it can be applied, said as a hint while typing', async () => {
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

    test.each([
        ['greater than (>)', { type: 'number', operator: 'gt', value: '1' }],
        ['is empty', { type: 'number', operator: 'empty' }],
    ])(
        'numbers in reverse order no longer block Apply once "%s" is chosen, as it shows no second number',
        async (label, applied) => {
            const store = await renderButton(range('1', '5'), NUMBER_COLUMN)

            typeInto('data-table-filter-value2', '0')
            await chooseOperator(label)
            fireEvent.click(applyButton())

            expect(store.getActions()[0].filter).toEqual(applied)
        }
    )
})

describe('FilterButton value list', () => {
    const OU_HEADER = {
        name: 'Org unit',
        dataKey: 'ou',
        type: 'string',
        renderer: 'renderorgunitname',
    }
    const GENDER_HEADER = { name: 'Gender', dataKey: 'gender', type: 'string' }
    const GENDER_OPTIONS_HEADER = { ...GENDER_HEADER, optionSet: 'os1' }
    const FEW_VALUES = { column: COLUMN }

    const listItems = () => [
        ...screen
            .getByTestId('data-table-filter-values-list')
            .querySelectorAll('li'),
    ]
    const listLabels = () => listItems().map((li) => li.textContent)
    const checkbox = (label) =>
        listItems()
            .find((li) => li.textContent.startsWith(label))
            .querySelector('input')
    const picked = () =>
        screen.getByTestId('data-table-filter-values-picked').textContent
    const preview = () => screen.getByTestId('data-table-filter-preview')
    const searchBox = () =>
        screen
            .queryByTestId('data-table-filter-values-search')
            ?.querySelector('input')
    const search = (text) => typeInto('data-table-filter-values-search', text)

    test('a column of preset values opens on "is one of", with nothing picked', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })

        expect(operatorSelect()).toHaveTextContent('is one of')
        expect(picked()).toBe('0 of 3 picked')
        expect(applyButton()).toBeDisabled()
    })

    test('lists the values by the names the cells show, with their row count, "No value" only when rows have none', async () => {
        await renderButton(
            { type: 'text', operator: 'in', values: ['ou1'] },
            { header: OU_HEADER, ...FEW_VALUES }
        )
        expect(listLabels()).toEqual(['Bo2', 'Kenema1'])
    })

    test('lists "No value" first, with its row count', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })
        expect(listLabels()).toEqual(['No value1', 'Female1', 'Male1'])
    })

    test('lists the values in the order of the column’s options once they have loaded', async () => {
        useOptionSet.mockReturnValue({
            optionSet: {
                id: 'os1',
                options: [{ name: 'Male' }, { name: 'Female' }],
            },
        })
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })
        expect(useOptionSet).toHaveBeenLastCalledWith('os1')
        expect(listLabels()).toEqual(['No value1', 'Male1', 'Female1'])
    })

    test('"is one of" applies the picked values, and shows the rows it keeps', async () => {
        const store = await renderButton(undefined, {
            header: OU_HEADER,
            ...FEW_VALUES,
        })

        await chooseOperator('is one of')
        fireEvent.click(checkbox('Kenema'))
        expect(preview()).toHaveTextContent('1 of 3 rows')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'in',
            values: ['ou2'],
        })
    })

    test('"is not one of" leaves out the picked values and keeps the rows without a value', async () => {
        const store = await renderButton(undefined, {
            header: GENDER_HEADER,
            ...FEW_VALUES,
        })

        await chooseOperator('is not one of')
        fireEvent.click(checkbox('Female'))
        expect(preview()).toHaveTextContent('2 of 3 rows')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'notIn',
            values: ['Female'],
        })
    })

    test('"No value" is picked like any other value', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(checkbox('No value'))

        expect(preview()).toHaveTextContent('1 of 3 rows')
        expect(picked()).toBe('1 of 3 picked')
    })

    test('keeps the picked values when switching between "is one of" and "is not one of"', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })

        fireEvent.click(checkbox('Male'))
        await chooseOperator('is not one of')

        expect(checkbox('Male')).toBeChecked()
        expect(preview()).toHaveTextContent('2 of 3 rows')
    })

    test('has no search box up to 8 values', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })
        expect(searchBox()).toBeUndefined()
    })

    test('the search narrows the list, without case or accents, and finds "No value" by its name', async () => {
        await renderButton(undefined, {
            column: {
                ...COLUMN,
                rows: [
                    ...MANY_VALUES_COLUMN.rows,
                    { id: 'Évora' },
                    { id: null },
                ],
            },
        })
        await chooseOperator('is one of')

        search('EVO')
        expect(listLabels()).toEqual(['Évora1'])
        search('no val')
        expect(listLabels()).toEqual(['No value1'])
        search('xyz')
        expect(listLabels()).toEqual(['No value matches'])
    })

    test('"Select all" and "Deselect all" act on the values the search matches', async () => {
        await renderButton()
        await chooseOperator('is one of')

        search('e1')
        fireEvent.click(screen.getByText('Select all'))
        expect(picked()).toBe('2 of 11 picked')

        search('')
        expect(checkbox('e10')).toBeChecked()
        expect(checkbox('e2')).not.toBeChecked()

        search('e10')
        fireEvent.click(screen.getByText('Deselect all'))
        expect(picked()).toBe('1 of 11 picked')
    })

    test('a long list shows its first 100 values, and the search reaches the others', async () => {
        await renderButton(undefined, {
            column: {
                ...COLUMN,
                rows: Array.from({ length: 1200 }, (_, i) => ({ id: `e${i}` })),
                keyAnalysisDigitGroupSeparator: DIGIT_GROUP_SEPARATOR_COMMA,
            },
        })
        await chooseOperator('is one of')

        expect(listItems()).toHaveLength(100)
        expect(
            screen.getByTestId('data-table-filter-values-more')
        ).toHaveTextContent(
            'The first 100 values are listed. Search to reach the others.'
        )
        expect(picked()).toBe('0 of 1,200 picked')
        expect(preview()).toHaveTextContent('1,200 of 1,200 rows')

        search('e1199')
        expect(listLabels()).toEqual(['e11991'])
        expect(
            screen.queryByTestId('data-table-filter-values-more')
        ).not.toBeInTheDocument()
    })

    test('lists the values picked before first, keeps them in place when unticked, and counts them in the first 100', async () => {
        await renderButton(
            { type: 'text', operator: 'in', values: ['e1150'] },
            {
                column: {
                    ...COLUMN,
                    rows: Array.from({ length: 1200 }, (_, i) => ({
                        id: `e${i}`,
                    })),
                },
            }
        )

        expect(listLabels()[0]).toBe('e11501')

        fireEvent.click(checkbox('e1150'))
        expect(checkbox('e1150')).not.toBeChecked()
        expect(listLabels()[0]).toBe('e11501')

        fireEvent.click(screen.getByText('Select all'))
        expect(picked()).toBe('1200 of 1200 picked')
        expect(listItems()).toHaveLength(100)
    })

    test('groups the digits of each value’s row count as the instance does', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            column: {
                ...COLUMN,
                rows: Array.from({ length: 1200 }, () => ({ gender: 'F' })),
                keyAnalysisDigitGroupSeparator: DIGIT_GROUP_SEPARATOR_COMMA,
            },
        })

        expect(listLabels()).toContain('F1,200')
    })

    test('says how many values only rows hidden by other filters have, so a short list isn’t read as all there is', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            column: {
                ...COLUMN,
                filters: {
                    ou: { type: 'text', operator: 'notIn', values: ['ou2'] },
                },
            },
        })

        expect(listLabels()).not.toContain('Male1')
        // Tests load no translations: plurals read singular
        expect(
            screen.getByTestId('data-table-filter-values-hidden')
        ).toHaveTextContent('1 value hidden by other filters')
    })

    test('a picked value other filters now hide stays listed first, with its name and no rows', async () => {
        await renderButton(
            { type: 'text', operator: 'in', values: ['ou2'] },
            {
                header: OU_HEADER,
                column: {
                    ...COLUMN,
                    filters: {
                        gender: {
                            type: 'text',
                            operator: 'notIn',
                            values: ['Male'],
                        },
                    },
                },
            }
        )

        expect(listLabels()).toEqual(['Kenema0', 'Bo2'])
        expect(checkbox('Kenema')).toBeChecked()
    })

    test('a condition on a column showing names is applied through the values it leaves out', async () => {
        const store = await renderButton(undefined, {
            header: OU_HEADER,
            ...FEW_VALUES,
        })

        typeText('ken')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'text',
            operator: 'contains',
            value: 'ken',
            excludedByCondition: ['ou1'],
        })
    })

    test('focuses the search box on open when the list has one', async () => {
        await renderButton(undefined, {
            header: { ...ID_HEADER, optionSet: 'os1' },
        })
        expect(searchBox()).toHaveFocus()
    })

    test('focuses the first checkbox on open when the list has no search box', async () => {
        await renderButton(undefined, {
            header: GENDER_OPTIONS_HEADER,
            ...FEW_VALUES,
        })
        expect(checkbox('No value')).toHaveFocus()
    })

    test('announces the row count to screen readers once typing pauses', async () => {
        await renderButton()
        const announced = screen.getByTestId(
            'data-table-filter-preview-announced'
        )

        typeText('e1')

        expect(preview()).toHaveTextContent('2 of 11 rows')
        expect(announced).toHaveTextContent('11 of 11 rows')
        await waitFor(() => expect(announced).toHaveTextContent('2 of 11 rows'))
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

    test('focuses the operator select on open and after an operator is chosen, so the calendar does not cover it', async () => {
        await renderButton(undefined, DATE_COLUMN)

        expect(operatorSelect()).toHaveFocus()
        expect(screen.queryByTestId('calendar')).not.toBeInTheDocument()

        await chooseOperator('exactly')

        expect(operatorSelect()).toHaveFocus()
        expect(screen.queryByTestId('calendar')).not.toBeInTheDocument()
    })

    test('a date column offers between, exactly, is not, after and before, each with "or including", then the list and empty operators', async () => {
        await renderButton(undefined, DATE_COLUMN)

        await openOperatorMenu()

        expect(
            screen.getAllByRole('option').map((option) => option.textContent)
        ).toEqual([
            'between',
            'exactly',
            'is not',
            'after',
            'after or including',
            'before',
            'before or including',
            'is one of',
            'is not one of',
            'is empty',
            'is not empty',
        ])
    })

    test('a date typed in part under another operator does not block "is empty"', async () => {
        const store = await renderButton(undefined, DATE_COLUMN)

        typeInto('data-table-filter-value', '2025-03')
        await chooseOperator('is empty')
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toEqual({
            type: 'date',
            operator: 'empty',
        })
    })

    const TIME_COLUMN = {
        filterType: 'time',
        header: { name: 'Time', dataKey: 'id', type: 'time' },
    }

    test('a time column offers its operators with "between, across midnight", "exactly" taking one time', async () => {
        const store = await renderButton(undefined, TIME_COLUMN)

        await openOperatorMenu()
        expect(
            screen.getAllByRole('option').map((option) => option.textContent)
        ).toEqual([
            'between',
            'between, across midnight',
            'exactly',
            'is not',
            'after',
            'after or including',
            'before',
            'before or including',
            'is one of',
            'is not one of',
            'is empty',
            'is not empty',
        ])
        fireEvent.click(screen.getByRole('option', { name: 'exactly' }))

        expect(
            screen.queryByTestId('data-table-filter-value2')
        ).not.toBeInTheDocument()
        typeInto('data-table-filter-value', '930')
        fireEvent.blur(valueInput())
        fireEvent.click(applyButton())

        expect(store.getActions()[0].filter).toMatchObject({
            type: 'time',
            operator: 'on',
            value: '09:30',
        })
    })

    test('"between, across midnight" takes a start time after the end time', async () => {
        const store = await renderButton(
            {
                type: 'time',
                operator: 'betweenAcrossMidnight',
                value: '06:00',
                value2: '22:00',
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
    // 6 dates and a row without one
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
    const preview = () => screen.getByTestId('data-table-filter-preview')

    test('an unfinished date keeps the count of every row', async () => {
        await renderButton(undefined, DATES_COLUMN)

        typeInto('data-table-filter-value', '11')
        typeInto('data-table-filter-value2', '9911-11')

        expect(preview()).toHaveTextContent('8 of 8 rows')
        expect(applyButton()).toBeDisabled()
    })

    test('a complete range counts the rows it keeps', async () => {
        await renderButton(undefined, DATES_COLUMN)

        typeInto('data-table-filter-value', '1992-01-01')
        typeInto('data-table-filter-value2', '1993-01-01')

        expect(preview()).toHaveTextContent('3 of 8 rows')
        expect(applyButton()).toBeEnabled()
    })

    test('reversed dates keep the count of every row, the error waiting for the field to be left', async () => {
        await renderButton(undefined, DATES_COLUMN)

        typeInto('data-table-filter-value', '1993-01-01')
        typeInto('data-table-filter-value2', '1991-01-01')

        expect(preview()).toHaveTextContent('8 of 8 rows')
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
    })

    test('offers the text operators, as other text columns do, and opens on "is one of"', async () => {
        await renderButton(undefined, {
            header: ICON_HEADER,
            column: ICON_COLUMN,
        })

        expect(operatorSelect()).toHaveTextContent('is one of')
        await openOperatorMenu()

        expect(
            screen.getAllByRole('option').map((option) => option.textContent)
        ).toEqual([
            'contains',
            'does not contain',
            'exactly',
            'is not',
            'starts with',
            'ends with',
            'is one of',
            'is not one of',
            'is empty',
            'is not empty',
        ])
        fireEvent.click(screen.getByRole('option', { name: 'is one of' }))
    })

    test('compares a text condition with the icon’s file name, not its path', async () => {
        await renderButton(undefined, {
            header: ICON_HEADER,
            column: ICON_COLUMN,
        })
        await chooseOperator('contains')

        typeText('05')
        expect(
            screen.getByTestId('data-table-filter-preview')
        ).toHaveTextContent('1 of 4 rows')

        typeText('png')
        expect(
            screen.getByTestId('data-table-filter-preview')
        ).toHaveTextContent('0 of 4 rows')
    })
})

describe('FilterButton popover', () => {
    // As browsers send it: the UI library's select reads keyCode
    const ESCAPE = { key: 'Escape', keyCode: 27 }

    test.each([
        ['the popover', () => window],
        ['the closed operator select', () => screen.getByRole('combobox')],
    ])('one Escape on %s closes the filter once', async (_, getTarget) => {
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

        fireEvent.keyDown(getTarget(), ESCAPE)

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

    test('Escape closes the open operator menu first, then the filter', async () => {
        await renderButton()

        await openOperatorMenu()
        expect(screen.getAllByRole('option')).not.toHaveLength(0)

        fireEvent.keyDown(operatorSelect(), ESCAPE)
        expect(screen.queryAllByRole('option')).toHaveLength(0)
        expect(
            screen.getByTestId('data-table-filter-popover')
        ).toBeInTheDocument()

        fireEvent.keyDown(operatorSelect(), ESCAPE)
        expect(
            screen.queryByTestId('data-table-filter-popover')
        ).not.toBeInTheDocument()
    })

    test('the operator select is named by the popover title', async () => {
        await renderButton()

        const title = document.getElementById(
            operatorSelect().getAttribute('aria-labelledby')
        )
        expect(title).toHaveTextContent('Filter by Event ID')
    })

    test('focuses the text input on open', async () => {
        await renderButton()

        expect(valueInput()).toHaveFocus()
    })

    test('focuses the operator select on open when the operator needs no value', async () => {
        await renderButton({ type: 'text', operator: 'empty' })

        expect(operatorSelect()).toHaveFocus()
    })

    // Moving focus away from the value input shows its error, a state update
    const focusOperatorSelect = () => act(() => operatorSelect().focus())

    test('arrow keys on the closed select change the operator and keep focus on it', async () => {
        await renderButton()
        focusOperatorSelect()

        fireEvent.keyDown(operatorSelect(), { key: 'ArrowDown' })

        expect(operatorSelect()).toHaveTextContent('does not contain')
        expect(operatorSelect()).toHaveFocus()
    })

    test('an operator chosen in the menu with Enter moves focus to the text input', async () => {
        await renderButton()
        focusOperatorSelect()

        fireEvent.keyDown(operatorSelect(), { key: 'Enter' })
        fireEvent.keyDown(operatorSelect(), { key: 'ArrowDown' })
        fireEvent.keyDown(operatorSelect(), { key: 'Enter' })

        expect(screen.queryAllByRole('option')).toHaveLength(0)
        expect(operatorSelect()).toHaveTextContent('does not contain')
        expect(valueInput()).toHaveFocus()
    })

    test('checks the current operator in the menu, while the arrow keys move only the highlight', async () => {
        await renderButton()
        const checkedOption = () =>
            screen
                .getByTestId('data-table-filter-operator-checkmark')
                .closest('[role="option"]')

        await openOperatorMenu()
        fireEvent.keyDown(operatorSelect(), { key: 'ArrowDown' })

        expect(checkedOption()).toHaveAccessibleName('contains')
        expect(
            screen.getByRole('option', { name: 'does not contain' })
        ).toHaveAttribute('aria-selected', 'true')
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
