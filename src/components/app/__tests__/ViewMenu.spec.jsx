import { HoverMenuBar } from '@dhis2/analytics'
import { render, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_TABLE_ACTIVE_LAYER_SET,
    DATA_TABLE_CLOSE,
} from '../../../constants/actionTypes.js'
import ViewMenu from '../ViewMenu.jsx'

const mockStore = configureMockStore()

const LAYERS = [
    { id: 'a', layer: 'thematic', isLoaded: true, data: [] },
    { id: 'b', layer: 'facility', isLoaded: true, data: [] },
]

const openMenu = ({ dataTable, mapViews = LAYERS }) => {
    const store = mockStore({
        dataTable: {
            openIds: [],
            activeLayerId: null,
            isPanelVisible: false,
            ...dataTable,
        },
        map: { mapViews },
    })
    render(
        <Provider store={store}>
            <HoverMenuBar>
                <ViewMenu />
            </HoverMenuBar>
        </Provider>
    )
    fireEvent.click(screen.getByText('View'))
    return store
}

const menuItem = () => screen.getByTestId('view-menu-toggle-data-table')

describe('ViewMenu', () => {
    test('shows the table of the first layer when none is open', () => {
        const store = openMenu({})

        fireEvent.click(screen.getByText('Show data table'))

        expect(store.getActions()).toEqual([
            { type: DATA_TABLE_ACTIVE_LAYER_SET, id: 'a' },
        ])
    })

    test('reopens the table that was on screen when the panel closed', () => {
        const store = openMenu({
            dataTable: { openIds: ['a', 'b'], activeLayerId: 'b' },
        })

        fireEvent.click(screen.getByText('Show data table'))

        expect(store.getActions()).toEqual([
            { type: DATA_TABLE_ACTIVE_LAYER_SET, id: 'b' },
        ])
    })

    test('hides the open table', () => {
        const store = openMenu({
            dataTable: {
                openIds: ['a'],
                activeLayerId: 'a',
                isPanelVisible: true,
            },
        })

        fireEvent.click(screen.getByText('Hide data table'))

        expect(store.getActions()).toEqual([{ type: DATA_TABLE_CLOSE }])
    })

    test('is disabled without a layer that can have a table', () => {
        openMenu({ mapViews: [] })

        expect(menuItem()).toHaveClass('disabled')
    })

    test('opens the table of a layer without data, which says why it has no rows', () => {
        openMenu({
            mapViews: [{ id: 'a', layer: 'thematic', isLoaded: false }],
        })

        expect(menuItem()).not.toHaveClass('disabled')
    })
})
