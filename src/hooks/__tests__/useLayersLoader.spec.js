import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import { EVENT_LAYER } from '../../constants/layers.js'
import eventLoader from '../../loaders/eventLoader.js'
import { useLayersLoader } from '../useLayersLoader.js'

let mockCachedData

jest.mock('../../components/map/MapApi.js', () => ({
    loadEarthEngineWorker: jest.fn(),
}))

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => ({}),
    useConfig: () => ({
        baseUrl: 'https://example.org',
        serverVersion: '2.42',
    }),
}))

jest.mock('@dhis2/app-service-alerts', () => ({
    useAlert: () => ({ show: jest.fn() }),
}))

jest.mock('@dhis2/analytics', () => ({
    Analytics: { getAnalytics: jest.fn(() => ({})) },
    useDataOutputPeriodTypes: () => undefined,
}))

jest.mock('../../components/cachedDataProvider/CachedDataProvider.jsx', () => ({
    useCachedData: () => mockCachedData,
}))

// Never resolves - the reload-trigger tests only care about the synchronous
// setLayerLoading dispatch, not the loader's eventual result.
jest.mock('../../loaders/eventLoader.js', () => ({
    __esModule: true,
    default: jest.fn(() => new Promise(() => {})),
}))

const mockStore = configureMockStore()

const renderWithStore = (state) => {
    const store = mockStore(state)
    const wrapper = ({ children }) => (
        <Provider store={store}>{children}</Provider>
    )
    renderHook(() => useLayersLoader(), { wrapper })
    return { store }
}

const baseLayer = {
    id: 'a',
    layer: EVENT_LAYER,
    isLoaded: true,
    isLoading: false,
}

beforeEach(() => {
    eventLoader.mockClear()
    mockCachedData = {
        systemSettings: { keyAnalysisDigitGroupSeparator: 'NONE' },
        currentUser: {
            id: 'user1',
            keyAnalysisDisplayProperty: 'name',
            userOrgUnitIdsByKeyword: {},
        },
        spatialSupport: true,
    }
})

describe('useLayersLoader - data table reload trigger', () => {
    test('does not reload a server-clustered layer when the table opens and forceClientCluster is not set', () => {
        const { store } = renderWithStore({
            map: {
                mapViews: [
                    { ...baseLayer, serverCluster: true, isExtended: false },
                ],
            },
            dataTable: 'a',
        })

        expect(store.getActions()).toEqual([])
    })

    test('reloads a server-clustered layer once forceClientCluster is set', () => {
        const { store } = renderWithStore({
            map: {
                mapViews: [
                    {
                        ...baseLayer,
                        serverCluster: true,
                        isExtended: false,
                        forceClientCluster: true,
                    },
                ],
            },
            dataTable: 'a',
        })

        expect(store.getActions()).toEqual([
            { type: 'LAYER_LOADING_SET', id: 'a' },
        ])
    })

    test('does not reload again once isExtended is true, even with forceClientCluster set (no loop)', () => {
        const { store } = renderWithStore({
            map: {
                mapViews: [
                    {
                        ...baseLayer,
                        serverCluster: false,
                        isExtended: true,
                        forceClientCluster: true,
                    },
                ],
            },
            dataTable: 'a',
        })

        expect(store.getActions()).toEqual([])
    })

    test('still reloads a non-clustered layer needing extended data (existing behavior preserved)', () => {
        const { store } = renderWithStore({
            map: {
                mapViews: [
                    { ...baseLayer, serverCluster: false, isExtended: false },
                ],
            },
            dataTable: 'a',
        })

        expect(store.getActions()).toEqual([
            { type: 'LAYER_LOADING_SET', id: 'a' },
        ])
    })
})

describe('useLayersLoader - data table filters after a load', () => {
    test('removes the filter of a column the edited layer no longer has, as it would hide every event', async () => {
        const AGE = 'w75KJ2mc4zz'
        const dataFilters = {
            [AGE]: { type: 'number', operator: 'gt', value: '5' },
            eventdate: { type: 'date', operator: 'notEmpty' },
        }
        eventLoader.mockResolvedValueOnce({
            ...baseLayer,
            data: [{ properties: { id: 'e1' } }],
            headers: [],
            dataFilters,
        })

        const { store } = renderWithStore({
            map: {
                mapViews: [{ ...baseLayer, isLoaded: false, dataFilters }],
            },
            dataTable: null,
        })

        await waitFor(() =>
            expect(store.getActions()).toContainEqual({
                type: 'DATA_FILTER_CLEAR',
                layerId: 'a',
                fieldId: AGE,
            })
        )
        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ fieldId: 'eventdate' })
        )
    })

    test('removes the Legend filter once when the edited layer shows other classes', async () => {
        const dataFilters = {
            legend: { type: 'text', operator: 'in', values: ['Low'] },
            eventdate: { type: 'date', operator: 'notEmpty' },
        }
        eventLoader.mockResolvedValueOnce({
            ...baseLayer,
            data: [{ properties: { id: 'e1', legend: 'Event' } }],
            headers: [],
            legend: { items: [{ name: 'Event', color: '#333333' }] },
            dataFilters,
        })

        const { store } = renderWithStore({
            map: {
                mapViews: [
                    {
                        ...baseLayer,
                        isLoaded: false,
                        legend: { items: [{ name: 'Low', color: '#ffffb2' }] },
                        dataFilters,
                    },
                ],
            },
            dataTable: null,
        })

        const clearsLegend = {
            type: 'DATA_FILTER_CLEAR',
            layerId: 'a',
            fieldId: 'legend',
        }
        await waitFor(() =>
            expect(store.getActions()).toContainEqual(clearsLegend)
        )
        expect(
            store.getActions().filter((a) => a.type === 'DATA_FILTER_CLEAR')
        ).toEqual([clearsLegend])
    })
})

describe('useLayersLoader - spatialSupport plumbing', () => {
    test('passes spatialSupport from useCachedData into the event loader call', () => {
        mockCachedData.spatialSupport = true

        renderWithStore({
            map: {
                mapViews: [{ ...baseLayer, isLoaded: false }],
            },
            dataTable: null,
        })

        expect(eventLoader).toHaveBeenCalledWith(
            expect.objectContaining({ spatialSupport: true })
        )
    })

    test('passes spatialSupport: false through unchanged', () => {
        mockCachedData.spatialSupport = false

        renderWithStore({
            map: {
                mapViews: [{ ...baseLayer, isLoaded: false }],
            },
            dataTable: null,
        })

        expect(eventLoader).toHaveBeenCalledWith(
            expect.objectContaining({ spatialSupport: false })
        )
    })
})
