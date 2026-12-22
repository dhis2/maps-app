import { act, render, screen, fireEvent, within } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import { applyMiddleware, combineReducers, createStore } from 'redux'
import { setActiveDataTableLayer } from '../../../actions/dataTable.js'
import dataTable from '../../../reducers/dataTable.js'
import featureReducer from '../../../reducers/feature.js'
import map from '../../../reducers/map.js'
import MapObjectProvider from '../../MapObjectProvider.jsx'
import DataTable from '../DataTable.jsx'
import { useTableData } from '../useTableData.js'

jest.mock('../useTableData.js', () => ({ useTableData: jest.fn() }))
jest.mock('../../map/MapApi.js', () => ({
    poleOfInaccessibility: jest.fn(),
}))
jest.mock('../useColumnWidths.js', () => ({
    useColumnWidths: () => ({
        headerRowRef: { current: null },
        columnWidths: [],
    }),
}))
jest.mock('../../cachedDataProvider/CachedDataProvider.jsx', () => ({
    useCachedData: () => ({ systemSettings: {} }),
}))
const mockScrollToIndex = jest.fn()
jest.mock('react-virtuoso', () => {
    const actual = jest.requireActual('react-virtuoso')
    const { createElement, forwardRef, useImperativeHandle } =
        jest.requireActual('react')
    return {
        ...actual,
        TableVirtuoso: forwardRef((props, ref) => {
            useImperativeHandle(ref, () => ({
                scrollToIndex: mockScrollToIndex,
            }))
            return createElement(actual.TableVirtuoso, props)
        }),
    }
})

const ACTIVE_FILL = 'var(--colors-blue700)'

const HEADERS = [
    { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
    { name: 'Value', dataKey: 'rawValue', type: 'number' },
    { name: 'Legend', dataKey: 'legend', type: 'string' },
    { name: 'Event date', dataKey: 'eventdate', type: 'date' },
    {
        name: 'Org unit hierarchy',
        dataKey: 'orgUnitPath',
        type: 'orgUnit',
        renderer: 'renderorgunit',
    },
    { name: 'Untyped', dataKey: 'untyped' },
]

const renderTable = (
    layerType = 'thematic',
    {
        feature = null,
        props = {},
        mapViews = [{ id: 'layer1', layer: layerType }],
    } = {}
) => {
    const actions = []
    const recordActions = () => (next) => (action) => {
        actions.push(action)
        return next(action)
    }
    const store = createStore(
        combineReducers({ map, dataTable, feature: featureReducer }),
        {
            map: { mapViews },
            dataTable: {
                activeLayerId: 'layer1',
                isPanelVisible: true,
            },
            feature,
        },
        applyMiddleware(recordActions)
    )
    store.getActions = () => actions
    const table = () => (
        <Provider store={store}>
            <MapObjectProvider>
                <DataTable availableWidth={800} {...props} />
            </MapObjectProvider>
        </Provider>
    )
    const { rerender } = render(table())
    return { store, rerender: () => rerender(table()) }
}

const lastSorting = () => {
    const { sortField, sortDirection } = useTableData.mock.lastCall[0]
    return { sortField, sortDirection }
}

const sortButton = (name) =>
    screen.getByRole('button', { name: `Sort by ${name}` })

const activeArrows = (name) =>
    [...sortButton(name).querySelectorAll('polygon')]
        .filter((p) => p.getAttribute('fill') === ACTIVE_FILL)
        .map((p) => p.getAttribute('points'))

const UP_ARROW = '4 7 12 7 8 2'
const DOWN_ARROW = '4 9 12 9 8 14'

const TABLE_DATA = {
    headers: HEADERS,
    visibleHeaders: HEADERS,
    rows: [],
    isLoading: false,
    error: null,
    totalCount: 3,
    filteredCount: 0,
    orgUnitIdToName: new Map(),
    filterRows: [],
}

beforeEach(() => {
    useTableData.mockReturnValue(TABLE_DATA)
})

describe('DataTable sorting and filtering', () => {
    test.each([
        ['the layer has no rows', { totalCount: 0 }],
        ['the table is loading', { isLoading: true }],
    ])('are disabled while %s', (_, state) => {
        useTableData.mockReturnValue({ ...TABLE_DATA, ...state })
        renderTable()

        expect(sortButton('Value')).toBeDisabled()
        expect(
            screen.getByTestId('data-table-filter-button-orgUnitOwn')
        ).toBeDisabled()
    })

    test('stay available when filters leave no rows, to change the filters', () => {
        renderTable()

        expect(sortButton('Value')).not.toBeDisabled()
        expect(
            screen.getByTestId('data-table-filter-button-orgUnitOwn')
        ).not.toBeDisabled()
    })
})

describe('DataTable column headers', () => {
    test('show each column name with a sort button', () => {
        renderTable()
        HEADERS.forEach(({ name }) => {
            expect(screen.getByText(name)).toBeInTheDocument()
            expect(sortButton(name)).toHaveAttribute(
                'data-test',
                `data-table-column-sort-button-${name}`
            )
        })
    })

    test('every typed column gets a filter button, the org unit hierarchy included; untyped columns get none', () => {
        renderTable()
        const filterButton = (dataKey) =>
            screen.queryByTestId(`data-table-filter-button-${dataKey}`)

        for (const dataKey of [
            'orgUnitOwn',
            'rawValue',
            'legend',
            'eventdate',
            'orgUnitPath',
        ]) {
            expect(filterButton(dataKey)).toBeEnabled()
        }
        expect(filterButton('untyped')).not.toBeInTheDocument()
    })

    test('put the filter button between the column name and the sort button', () => {
        renderTable()
        const header = sortButton('Org unit').closest('th')
        const buttons = within(header).getAllByRole('button')

        expect(buttons.map((b) => b.getAttribute('data-test'))).toEqual([
            'data-table-filter-button-orgUnitOwn',
            'data-table-column-sort-button-Org unit',
        ])
    })

    test('highlight the arrow of the sort direction on the sorted column only', () => {
        renderTable()
        expect(activeArrows('Value')).toEqual([])

        fireEvent.click(sortButton('Value'))
        expect(activeArrows('Value')).toEqual([UP_ARROW])
        expect(activeArrows('Org unit')).toEqual([])

        fireEvent.click(sortButton('Value'))
        expect(activeArrows('Value')).toEqual([DOWN_ARROW])

        fireEvent.click(sortButton('Value'))
        expect(activeArrows('Value')).toEqual([])
    })

    test('sorting starts by the name field, ascending', () => {
        renderTable()
        expect(lastSorting()).toEqual({
            sortField: 'name',
            sortDirection: 'asc',
        })
    })

    test('the sort button sorts by its column, ascending then descending, then back to layer order', () => {
        renderTable()
        const button = sortButton('Value')

        fireEvent.click(button)
        expect(lastSorting()).toEqual({
            sortField: 'rawValue',
            sortDirection: 'asc',
        })

        fireEvent.click(button)
        expect(lastSorting()).toEqual({
            sortField: 'rawValue',
            sortDirection: 'desc',
        })

        fireEvent.click(button)
        expect(lastSorting()).toEqual({
            sortField: null,
            sortDirection: 'asc',
        })
    })

    test('hiding the sorted column returns the table to its opening order', () => {
        const { rerender } = renderTable()
        fireEvent.click(sortButton('Value'))
        fireEvent.click(sortButton('Value'))

        useTableData.mockReturnValue({
            ...TABLE_DATA,
            visibleHeaders: HEADERS.filter((h) => h.dataKey !== 'rawValue'),
        })
        rerender()

        expect(lastSorting()).toEqual({
            sortField: 'name',
            sortDirection: 'asc',
        })
    })

    test("each layer's table keeps its own sort", () => {
        const { store } = renderTable('thematic', {
            mapViews: [
                { id: 'layer1', layer: 'thematic' },
                { id: 'layer2', layer: 'thematic' },
            ],
        })
        fireEvent.click(sortButton('Value'))

        act(() => store.dispatch(setActiveDataTableLayer('layer2')))
        expect(lastSorting()).toEqual({
            sortField: 'name',
            sortDirection: 'asc',
        })

        act(() => store.dispatch(setActiveDataTableLayer('layer1')))
        expect(lastSorting()).toEqual({
            sortField: 'rawValue',
            sortDirection: 'asc',
        })
    })

    test('a reload keeps the sort while the sorted column is not back yet', () => {
        const { rerender } = renderTable()
        fireEvent.click(sortButton('Value'))

        const withoutValue = HEADERS.filter((h) => h.dataKey !== 'rawValue')
        useTableData.mockReturnValue({
            ...TABLE_DATA,
            isLoading: true,
            visibleHeaders: withoutValue,
        })
        rerender()
        useTableData.mockReturnValue(TABLE_DATA)
        rerender()

        expect(lastSorting()).toEqual({
            sortField: 'rawValue',
            sortDirection: 'asc',
        })
    })

    test('are offered to the Columns button only once loaded, as an event layer adds its data elements last', () => {
        const onHeadersChange = jest.fn()
        useTableData.mockReturnValue({ ...TABLE_DATA, isLoading: true })
        const { rerender } = renderTable('event', {
            props: { onHeadersChange },
        })
        expect(onHeadersChange).toHaveBeenLastCalledWith(null, 'layer1')

        useTableData.mockReturnValue(TABLE_DATA)
        rerender()
        expect(onHeadersChange).toHaveBeenLastCalledWith(HEADERS, 'layer1')
    })
})

describe('DataTable "Show in data table" from a map popup', () => {
    const row = (id) => [{ dataKey: 'id', value: id, itemId: id }]
    const popupFeature = { id: 'ou2', layerId: 'layer1', origin: 'popup' }

    beforeEach(() => {
        jest.useFakeTimers()
        mockScrollToIndex.mockClear()
    })
    afterEach(() => jest.useRealTimers())

    test("scrolls to the feature's row", () => {
        useTableData.mockReturnValue({
            ...TABLE_DATA,
            rows: [row('ou1'), row('ou2')],
        })
        renderTable('thematic', { feature: popupFeature })
        jest.advanceTimersByTime(300)

        expect(mockScrollToIndex).toHaveBeenCalledWith({
            index: 1,
            align: 'center',
        })
    })

    test('does not scroll back to it when the rows are sorted or filtered afterwards', () => {
        useTableData.mockReturnValue({
            ...TABLE_DATA,
            rows: [row('ou1'), row('ou2')],
        })
        const { rerender } = renderTable('thematic', { feature: popupFeature })
        jest.advanceTimersByTime(300)

        useTableData.mockReturnValue({
            ...TABLE_DATA,
            rows: [row('ou2'), row('ou1')],
        })
        rerender()
        jest.advanceTimersByTime(300)

        expect(mockScrollToIndex).toHaveBeenCalledTimes(1)
    })
})

describe('DataTable message instead of the table', () => {
    const NO_DATA = {
        title: 'No data to show',
        description: 'This layer has no features for its current settings.',
    }

    beforeEach(() => {
        useTableData.mockReturnValue({
            headers: null,
            visibleHeaders: [],
            rows: null,
            isLoading: false,
            error: NO_DATA,
            totalCount: 0,
            filteredCount: 0,
            orgUnitIdToName: new Map(),
            filterRows: [],
        })
    })

    test('offers to edit the layer, whose settings decide its features', () => {
        const { store } = renderTable('thematic')

        expect(screen.getByText(NO_DATA.title)).toBeInTheDocument()
        expect(screen.getByText(NO_DATA.description)).toBeInTheDocument()
        fireEvent.click(screen.getByText('Edit layer'))
        expect(store.getActions()).toContainEqual(
            expect.objectContaining({ type: 'LAYER_EDIT' })
        )
    })

    test('offers nothing for an external layer, which comes with its features', () => {
        renderTable('geoJsonUrl')

        expect(screen.getByText(NO_DATA.title)).toBeInTheDocument()
        expect(screen.queryByText('Edit layer')).toBeNull()
    })

    test('waits for a loading layer instead, which has no rows yet', () => {
        useTableData.mockReturnValue({
            ...TABLE_DATA,
            headers: null,
            visibleHeaders: [],
            rows: null,
            error: NO_DATA,
            isLoading: true,
        })
        renderTable('thematic')

        expect(screen.queryByText(NO_DATA.title)).toBeNull()
        expect(
            screen.getByTestId('dhis2-uicore-circularloader')
        ).toBeInTheDocument()
    })
})
