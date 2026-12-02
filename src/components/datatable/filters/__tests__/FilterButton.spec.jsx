import { act, render, fireEvent, screen, within } from '@testing-library/react'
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
