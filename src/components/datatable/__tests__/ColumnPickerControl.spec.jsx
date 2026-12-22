import { render, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_FILTER_CLEAR,
    DATA_TABLE_COLUMN_CONFIG_SET,
} from '../../../constants/actionTypes.js'
import ColumnPickerControl from '../controls/ColumnPickerControl.jsx'

const mockStore = configureMockStore()

const headers = [
    { name: 'Name', dataKey: 'name' },
    { name: 'Value', dataKey: 'rawValue' },
    { name: 'Legend', dataKey: 'legend' },
    { name: 'ID', dataKey: 'id', defaultHidden: true },
]

const renderColumnPicker = (props) => {
    const store = mockStore({})
    const result = render(
        <Provider store={store}>
            <ColumnPickerControl
                layerId="layer1"
                allHeaders={headers}
                {...props}
            />
        </Provider>
    )
    return { ...result, store }
}

const openPicker = () =>
    fireEvent.click(screen.getByTestId('data-table-column-picker-button'))

describe('ColumnPickerControl', () => {
    test('is disabled when there are no headers yet', () => {
        renderColumnPicker({ allHeaders: null })
        expect(
            screen.getByTestId('data-table-column-picker-button')
        ).toBeDisabled()
    })

    test('is disabled when allHeaders is an empty array', () => {
        renderColumnPicker({ allHeaders: [] })
        expect(
            screen.getByTestId('data-table-column-picker-button')
        ).toBeDisabled()
    })

    test('is enabled once headers are available', () => {
        renderColumnPicker()
        expect(
            screen.getByTestId('data-table-column-picker-button')
        ).not.toBeDisabled()
    })

    test('a click on the disabled trigger does not open the popover', () => {
        renderColumnPicker({ allHeaders: [] })
        openPicker()
        expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    })
})

const pickedLabels = () =>
    Array.from(
        screen
            .getByTestId('dhis2-uicore-transfer-pickedoptions')
            .querySelectorAll('[data-test="dhis2-uicore-transferoption"]')
    ).map((option) => option.textContent)

describe('Columns modal', () => {
    test('lists the shown columns as selected, the hidden ones as available', () => {
        renderColumnPicker()
        openPicker()

        expect(pickedLabels()).toEqual(['Name', 'Value', 'Legend'])
        expect(
            screen.getByTestId('dhis2-uicore-transfer-sourceoptions')
        ).toHaveTextContent('ID')
    })

    test('closes on Escape', () => {
        renderColumnPicker()
        openPicker()

        fireEvent.keyDown(document, { key: 'Escape' })

        expect(screen.queryByTestId('columns-modal')).not.toBeInTheDocument()
    })

    test('updates the columns with the ones unticked, keeping the layer order', () => {
        const { store } = renderColumnPicker()
        openPicker()

        fireEvent.click(screen.getByText('Value'))
        fireEvent.click(
            screen.getByTestId('dhis2-uicore-transfer-actions-removeindividual')
        )
        fireEvent.click(screen.getByTestId('columns-modal-apply'))

        expect(store.getActions()).toEqual([
            {
                type: DATA_TABLE_COLUMN_CONFIG_SET,
                layerId: 'layer1',
                config: { shownKeys: [], hiddenKeys: ['rawValue'] },
            },
        ])
    })

    test('lists a filtered or sorted column as selected, even one hidden by default', () => {
        renderColumnPicker({
            dataFilters: {
                id: { type: 'text', operator: 'notIn', values: ['a'] },
            },
            dataTableSort: { sortField: 'id', sortDirection: 'asc' },
        })
        openPicker()

        expect(pickedLabels()).toEqual(['Name', 'Value', 'Legend', 'ID'])
    })

    test('hiding a filtered column drops its filter, as it would still hide rows and map features', () => {
        const { store } = renderColumnPicker({
            dataFilters: {
                rawValue: { type: 'number', operator: 'gt', value: '5' },
                legend: { type: 'text', operator: 'notIn', values: ['Low'] },
            },
        })
        openPicker()

        fireEvent.click(screen.getByText('Value'))
        fireEvent.click(
            screen.getByTestId('dhis2-uicore-transfer-actions-removeindividual')
        )
        fireEvent.click(screen.getByTestId('columns-modal-apply'))

        expect(store.getActions()).toContainEqual({
            type: DATA_FILTER_CLEAR,
            layerId: 'layer1',
            fieldId: 'rawValue',
        })
        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ fieldId: 'legend' })
        )
    })

    test('reset to default goes back to the default columns, stored as no settings', () => {
        const { store } = renderColumnPicker({
            columnConfig: {
                shownKeys: ['id'],
                hiddenKeys: ['name', 'rawValue', 'legend'],
            },
        })
        openPicker()
        expect(pickedLabels()).toEqual(['ID'])

        fireEvent.click(screen.getByTestId('columns-modal-reset'))
        expect(pickedLabels()).toEqual(['Name', 'Value', 'Legend'])
        fireEvent.click(screen.getByTestId('columns-modal-apply'))

        expect(store.getActions()).toEqual([
            {
                type: DATA_TABLE_COLUMN_CONFIG_SET,
                layerId: 'layer1',
                config: undefined,
            },
        ])
    })
})
