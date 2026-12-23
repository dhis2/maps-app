import { renderHook, act, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import { applyMiddleware, combineReducers, createStore } from 'redux'
import thunk from 'redux-thunk'
import { setManagedLayerSources } from '../../actions/layerSources.js'
import layerSources from '../../reducers/layerSources.js'
import useManagedLayerSources from '../useManagedLayerSources.js'

const mockAlerts = {}
let mockEngine

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => mockEngine,
    useAlert: (message) => {
        mockAlerts[message] ??= { show: jest.fn() }
        return mockAlerts[message]
    },
}))

const SAVE_ERROR = 'Layer source changes could not be saved'

const loaded = (ids) => ({ ids, savedIds: ids, stored: true })

const renderWithManaged = (managed) => {
    const store = createStore(
        combineReducers({ layerSources }),
        applyMiddleware(thunk)
    )
    store.dispatch(setManagedLayerSources(managed))
    const wrapper = ({ children }) => (
        <Provider store={store}>{children}</Provider>
    )
    const { result } = renderHook(() => useManagedLayerSources(), {
        wrapper,
    })
    return { result, store }
}

const sentRequests = () =>
    mockEngine.mutate.mock.calls.map(([{ resource, type, data }]) => ({
        resource,
        type,
        data,
    }))

describe('useManagedLayerSources', () => {
    beforeEach(() => {
        mockEngine = { mutate: jest.fn(() => Promise.resolve({})) }
        Object.values(mockAlerts).forEach((alert) => alert.show.mockClear())
    })

    it('shows a layer at once and saves the list of the instance', async () => {
        const { result, store } = renderWithManaged(loaded(['elevation']))

        act(() => result.current.showLayerSource('landcover'))

        expect(result.current.managedLayerSources).toEqual([
            'elevation',
            'landcover',
        ])
        await waitFor(() =>
            expect(store.getState().layerSources).toEqual(
                loaded(['elevation', 'landcover'])
            )
        )
        expect(sentRequests()).toEqual([
            {
                resource: 'dataStore/DHIS2_MAPS_APP_CORE/MANAGED_LAYER_SOURCES',
                type: 'update',
                data: ['elevation', 'landcover'],
            },
        ])
    })

    it('keeps both changes when a second one is made before the first is saved', async () => {
        let answerFirstSave
        mockEngine.mutate.mockImplementationOnce(
            () => new Promise((resolve) => (answerFirstSave = resolve))
        )
        const { result, store } = renderWithManaged(loaded([]))

        act(() => result.current.showLayerSource('elevation'))
        await waitFor(() => expect(mockEngine.mutate).toHaveBeenCalled())
        act(() => result.current.showLayerSource('landcover'))
        await act(async () => answerFirstSave({}))

        await waitFor(() =>
            expect(store.getState().layerSources).toEqual(
                loaded(['elevation', 'landcover'])
            )
        )
        expect(sentRequests().map(({ data }) => data)).toEqual([
            ['elevation'],
            ['elevation', 'landcover'],
        ])
    })

    it('goes back to the saved list and shows an alert when saving fails', async () => {
        mockEngine.mutate.mockImplementationOnce(() =>
            Promise.reject(new Error('500'))
        )
        const { result, store } = renderWithManaged(
            loaded(['elevation', 'landcover'])
        )

        act(() => result.current.hideLayerSource('elevation'))
        expect(result.current.managedLayerSources).toEqual(['landcover'])

        await waitFor(() =>
            expect(mockAlerts[SAVE_ERROR].show).toHaveBeenCalled()
        )
        expect(store.getState().layerSources).toEqual(
            loaded(['elevation', 'landcover'])
        )
    })
})
