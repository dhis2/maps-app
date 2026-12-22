import { render, fireEvent, screen, within } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import { DATA_TABLE_ACTIVE_LAYER_SET } from '../../../constants/actionTypes.js'
import WindowDimensionsProvider from '../../WindowDimensionsProvider.jsx'
import BottomPanel from '../BottomPanel.jsx'

jest.mock('../DataTable.jsx', () => {
    const DataTableMock = () => <div data-testid="datatable-mock" />
    DataTableMock.displayName = 'DataTableMock'
    return DataTableMock
})
jest.mock('../../cachedDataProvider/CachedDataProvider.jsx', () => ({
    useCachedData: () => ({ systemSettings: {} }),
}))

const mockStore = configureMockStore()

// jsdom doesn't implement pointer capture or ResizeObserver
beforeAll(() => {
    Element.prototype.setPointerCapture = jest.fn()
    Element.prototype.releasePointerCapture = jest.fn()
    global.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    }
})

const DATA_TABLE_HEIGHT = 300

const openTable = (id) => ({
    activeLayerId: id,
    isPanelVisible: true,
})

const layer = (id, name) => ({
    id,
    name,
    layer: 'thematic',
    isLoaded: true,
    data: [],
})

const createStore = ({ dataTable, mapViews }) =>
    mockStore({
        ui: {
            dataTableHeight: DATA_TABLE_HEIGHT,
        },
        dataTable,
        map: { mapViews },
    })

const panel = (store) => (
    <Provider store={store}>
        <WindowDimensionsProvider>
            <BottomPanel />
        </WindowDimensionsProvider>
    </Provider>
)

const renderBottomPanel = ({
    dataTable = openTable('layer1'),
    mapViews = [layer('layer1', 'Layer 1')],
} = {}) => {
    const store = createStore({ dataTable, mapViews })
    const { container, rerender } = render(panel(store))
    const rerenderWithLayers = (newMapViews) =>
        rerender(panel(createStore({ dataTable, mapViews: newMapViews })))
    return {
        handle: container.querySelector('.resizeHandle'),
        store,
        rerenderWithLayers,
    }
}

const getDisplayHeight = () =>
    document.documentElement.style.getPropertyValue('--data-table-height')

describe('BottomPanel resize cancel', () => {
    test('cancelling a drag that never collapsed the panel reverts the transient height', () => {
        const { handle } = renderBottomPanel()
        expect(getDisplayHeight()).toBe(`${DATA_TABLE_HEIGHT}px`)

        fireEvent.pointerDown(handle, { pointerId: 1, clientY: 500 })
        fireEvent.pointerMove(handle, { pointerId: 1, clientY: 600 })
        expect(getDisplayHeight()).not.toBe(`${DATA_TABLE_HEIGHT}px`)

        fireEvent.pointerCancel(handle, { pointerId: 1, clientY: 600 })
        expect(getDisplayHeight()).toBe(`${DATA_TABLE_HEIGHT}px`)
    })

    test('cancelling a drag that collapsed the panel restores the pre-drag expanded height', () => {
        const { handle } = renderBottomPanel()
        expect(getDisplayHeight()).toBe(`${DATA_TABLE_HEIGHT}px`)

        fireEvent.pointerDown(handle, { pointerId: 1, clientY: 500 })
        // Drag far enough down to cross the collapse threshold (MIN_HEIGHT)
        fireEvent.pointerMove(handle, {
            pointerId: 1,
            clientY: window.innerHeight,
        })
        expect(getDisplayHeight()).not.toBe(`${DATA_TABLE_HEIGHT}px`)

        fireEvent.pointerCancel(handle, { pointerId: 1, clientY: 0 })
        expect(getDisplayHeight()).toBe(`${DATA_TABLE_HEIGHT}px`)
    })
})

describe('BottomPanel toolbar', () => {
    test('shows the name of the layer whose table is open', () => {
        renderBottomPanel({
            dataTable: openTable('layer2'),
            mapViews: [layer('layer1', 'Layer 1'), layer('layer2', 'Layer 2')],
        })

        expect(screen.getByText('Layer 2')).toBeInTheDocument()
        expect(screen.queryByText('Layer 1')).not.toBeInTheDocument()
    })

    test('shows the layer name first, then Columns, collapse and close at the end', () => {
        renderBottomPanel()

        const toolbarOrder = [
            screen.getByText('Layer 1'),
            screen.getByRole('button', { name: 'Columns' }),
            screen.getByRole('button', { name: 'Collapse' }),
            screen.getByRole('button', { name: 'Close' }),
        ]
        toolbarOrder.slice(1).forEach((element, i) => {
            expect(
                toolbarOrder[i].compareDocumentPosition(element) &
                    Node.DOCUMENT_POSITION_FOLLOWING
            ).toBeTruthy()
        })
    })
})

describe('BottomPanel layer dropdown', () => {
    test('shows a single layer in the same place and look, with nothing to open', () => {
        renderBottomPanel({ mapViews: [layer('layer1', 'ANC coverage')] })

        const selector = screen.getByTestId('data-table-layer-selector')
        expect(within(selector).getByText('Layer')).toBeInTheDocument()
        expect(within(selector).getByText('ANC coverage')).toBeInTheDocument()
        expect(selector.tagName).not.toBe('BUTTON')
    })

    test('lists the layers top first as the layers panel does, and ticks the one on screen', async () => {
        renderBottomPanel({
            mapViews: [
                layer('layer1', 'ANC coverage'),
                layer('layer2', 'Malaria cases'),
            ],
        })

        fireEvent.click(screen.getByTestId('data-table-layer-selector'))
        const items = within(
            await screen.findByTestId('data-table-layer-menu')
        ).getAllByRole('menuitem')

        expect(items.map((item) => item.textContent)).toEqual([
            'Malaria cases',
            'ANC coverage',
        ])
        expect(items[0].querySelector('svg')).toBeNull()
        expect(items[1].querySelector('svg')).not.toBeNull()
    })

    test('follows the layers panel when the layers are reordered, and keeps the tick on the same layer', async () => {
        const anc = layer('layer1', 'ANC coverage')
        const malaria = layer('layer2', 'Malaria cases')
        const { rerenderWithLayers } = renderBottomPanel({
            mapViews: [anc, malaria],
        })

        rerenderWithLayers([malaria, anc])

        fireEvent.click(screen.getByTestId('data-table-layer-selector'))
        const items = within(
            await screen.findByTestId('data-table-layer-menu')
        ).getAllByRole('menuitem')

        expect(items.map((item) => item.textContent)).toEqual([
            'ANC coverage',
            'Malaria cases',
        ])
        expect(items[0].querySelector('svg')).not.toBeNull()
        expect(items[1].querySelector('svg')).toBeNull()
    })

    test('switches to the table of the layer chosen in the dropdown', async () => {
        const { store } = renderBottomPanel({
            mapViews: [
                layer('layer1', 'ANC coverage'),
                layer('layer2', 'Malaria cases'),
            ],
        })

        fireEvent.click(
            within(screen.getByTestId('data-table-layer-selector')).getByText(
                'ANC coverage'
            )
        )
        fireEvent.click(await screen.findByText('Malaria cases'))

        expect(store.getActions()).toContainEqual({
            type: DATA_TABLE_ACTIVE_LAYER_SET,
            id: 'layer2',
        })
    })
})
