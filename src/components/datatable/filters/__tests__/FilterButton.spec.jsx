import { act, render, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_FILTER_CLEAR,
    DATA_FILTER_SET,
} from '../../../../constants/actionTypes.js'
import FilterButton from '../FilterButton.jsx'
import FilterPopover from '../FilterPopover.jsx'

const mockStore = configureMockStore()

const ID_HEADER = { name: 'Event ID', dataKey: 'id', type: 'string' }

const renderButton = async (
    filter,
    { filterType = 'text', header = ID_HEADER } = {}
) => {
    const store = mockStore({})
    render(
        <Provider store={store}>
            <FilterButton
                layerId="layer1"
                header={header}
                filterType={filterType}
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

const operatorSelect = () => screen.getByRole('combobox')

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

    test('offers the text operators, then "is empty" and "is not empty"', async () => {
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

    test('hides its tooltip while the popover is open, so it never covers the popover', () => {
        jest.useFakeTimers()
        render(
            <Provider store={mockStore({})}>
                <FilterButton
                    layerId="layer1"
                    header={ID_HEADER}
                    filterType="text"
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
