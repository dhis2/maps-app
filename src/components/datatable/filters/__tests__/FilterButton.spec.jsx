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

    test('arrow keys on the closed select change the operator and keep focus on it', async () => {
        await renderButton()
        operatorSelect().focus()

        fireEvent.keyDown(operatorSelect(), { key: 'ArrowDown' })

        expect(operatorSelect()).toHaveTextContent('does not contain')
        expect(operatorSelect()).toHaveFocus()
    })

    test('an operator chosen in the menu with Enter moves focus to the text input', async () => {
        await renderButton()
        operatorSelect().focus()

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
