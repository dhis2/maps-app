import { render, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import DataTableToggleButton from '../DataTableToggleButton.jsx'

const mockStore = configureMockStore()

const renderButton = (layer, dataTable, props = {}) => {
    render(
        <Provider
            store={mockStore({
                dataTable: {
                    openIds: [],
                    activeLayerId: null,
                    isPanelVisible: false,
                    ...dataTable,
                },
            })}
        >
            <DataTableToggleButton
                layer={layer}
                toggleDataTable={jest.fn()}
                {...props}
            />
        </Provider>
    )
    return screen.getByTestId('layer-data-table-button')
}

const thematic = { id: 'a', layer: 'thematic', data: [] }

describe('DataTableToggleButton', () => {
    test('shows the table of a layer with data', () => {
        const button = renderButton(thematic)

        expect(button).toBeEnabled()
        expect(button).toHaveAttribute('aria-label', 'Show data table')
        expect(button).toHaveAttribute('aria-pressed', 'false')
    })

    test('hides the table on screen', () => {
        const button = renderButton(thematic, {
            openIds: ['a'],
            activeLayerId: 'a',
            isPanelVisible: true,
        })

        expect(button).toHaveAttribute('aria-label', 'Hide data table')
        expect(button).toHaveAttribute('aria-pressed', 'true')
    })

    test('marks an open table that another table hides, and shows it', () => {
        const button = renderButton(thematic, {
            openIds: ['a', 'b'],
            activeLayerId: 'b',
            isPanelVisible: true,
        })

        expect(button).toHaveAttribute('aria-label', 'Show data table')
        expect(button).toHaveAttribute('aria-pressed', 'true')
    })

    test('says the layer’s table is filtered, since the filters also hide features on the map', () => {
        const filtered = {
            ...thematic,
            dataFilters: { rawValue: { type: 'number', excluded: [''] } },
        }

        expect(renderButton(filtered)).toHaveAttribute(
            'aria-label',
            'Show data table (filtered)'
        )
    })

    test('is enabled for a server-clustered event layer with no data yet', () => {
        const button = renderButton({
            id: 'a',
            layer: 'event',
            serverCluster: true,
        })

        expect(button).toBeEnabled()
    })

    test('is disabled for a layer without data', () => {
        expect(renderButton({ id: 'a', layer: 'thematic' })).toBeDisabled()
    })

    test('is disabled for a layer with an error', () => {
        expect(renderButton(thematic, {}, { hasError: true })).toBeDisabled()
    })

    test('can still hide the table on screen when its layer has an error', () => {
        const button = renderButton(
            thematic,
            { openIds: ['a'], activeLayerId: 'a', isPanelVisible: true },
            { hasError: true }
        )

        expect(button).toBeEnabled()
    })
})
