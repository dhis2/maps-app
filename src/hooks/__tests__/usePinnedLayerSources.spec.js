import { renderHook, act, waitFor } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import { applyMiddleware, combineReducers, createStore } from 'redux'
import thunk from 'redux-thunk'
import { setPinnedLayerSources } from '../../actions/layerSources.js'
import pinnedLayerSources from '../../reducers/pinnedLayerSources.js'
import usePinnedLayerSources from '../usePinnedLayerSources.js'

const mockAlerts = {}
let mockEngine

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => mockEngine,
    useAlert: (message) => {
        mockAlerts[message] ??= { show: jest.fn() }
        return mockAlerts[message]
    },
}))

const SAVE_ERROR = 'Pinned layers could not be saved'
const LOAD_ERROR =
    'Pinned layers could not be loaded. Reload the page to try again.'
const RESOURCE = 'userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES'

const httpError = (httpStatusCode) =>
    Object.assign(new Error(String(httpStatusCode)), {
        details: { httpStatusCode },
    })

const loaded = (ids, stored = true) => ({ ids, savedIds: ids, stored })

const renderWithPins = (pinned) => {
    const store = createStore(
        combineReducers({ pinnedLayerSources }),
        applyMiddleware(thunk)
    )
    if (pinned) {
        store.dispatch(setPinnedLayerSources(pinned))
    }
    const wrapper = ({ children }) => (
        <Provider store={store}>{children}</Provider>
    )
    const { result } = renderHook(() => usePinnedLayerSources(), { wrapper })
    return { result, store }
}

const sentRequests = () =>
    mockEngine.mutate.mock.calls.map(([{ type, data }]) => ({ type, data }))

describe('usePinnedLayerSources', () => {
    beforeEach(() => {
        mockEngine = { mutate: jest.fn(() => Promise.resolve({})) }
        Object.values(mockAlerts).forEach((alert) => alert.show.mockClear())
    })

    it('creates the key for users who never changed their pins', async () => {
        const { result, store } = renderWithPins(loaded(['thematic'], false))

        act(() => result.current.togglePin('elevation'))

        expect(result.current.pinnedIds).toEqual(['thematic', 'elevation'])
        await waitFor(() =>
            expect(store.getState().pinnedLayerSources).toEqual(
                loaded(['thematic', 'elevation'])
            )
        )
        expect(mockEngine.mutate).toHaveBeenCalledWith({
            resource: RESOURCE,
            type: 'create',
            data: ['thematic', 'elevation'],
        })
    })

    it('updates the key once it exists', async () => {
        const { result, store } = renderWithPins(loaded(['thematic']))

        act(() => result.current.togglePin('thematic'))

        await waitFor(() =>
            expect(store.getState().pinnedLayerSources).toEqual(loaded([]))
        )
        expect(sentRequests()).toEqual([{ type: 'update', data: [] }])
    })

    it('updates the key when another tab created it in the meantime', async () => {
        mockEngine.mutate
            .mockImplementationOnce(() => Promise.reject(httpError(409)))
            .mockImplementationOnce(() => Promise.resolve({}))
        const { result, store } = renderWithPins(loaded(['thematic'], false))

        act(() => result.current.togglePin('event'))

        await waitFor(() =>
            expect(store.getState().pinnedLayerSources).toEqual(
                loaded(['thematic', 'event'])
            )
        )
        expect(sentRequests()).toEqual([
            { type: 'create', data: ['thematic', 'event'] },
            { type: 'update', data: ['thematic', 'event'] },
        ])
        expect(mockAlerts[SAVE_ERROR].show).not.toHaveBeenCalled()
    })

    it('goes back to the last saved pins and shows an alert when saving fails', async () => {
        mockEngine.mutate.mockImplementationOnce(() =>
            Promise.reject(httpError(500))
        )
        const { result, store } = renderWithPins(loaded(['thematic']))

        act(() => result.current.togglePin('event'))
        expect(result.current.pinnedIds).toEqual(['thematic', 'event'])

        await waitFor(() =>
            expect(mockAlerts[SAVE_ERROR].show).toHaveBeenCalled()
        )
        expect(store.getState().pinnedLayerSources).toEqual(
            loaded(['thematic'])
        )
    })

    it('sends one save at a time, with the latest pins', async () => {
        let answerFirstSave
        mockEngine.mutate.mockImplementationOnce(
            () => new Promise((resolve) => (answerFirstSave = resolve))
        )
        const { result, store } = renderWithPins(loaded(['thematic'], false))

        act(() => result.current.togglePin('event'))
        await waitFor(() => expect(mockEngine.mutate).toHaveBeenCalled())
        act(() => result.current.togglePin('facility'))
        act(() => result.current.togglePin('orgUnit'))
        await act(() => Promise.resolve())

        expect(sentRequests()).toEqual([
            { type: 'create', data: ['thematic', 'event'] },
        ])

        await act(async () => answerFirstSave({}))

        await waitFor(() =>
            expect(store.getState().pinnedLayerSources).toEqual(
                loaded(['thematic', 'event', 'facility', 'orgUnit'])
            )
        )
        expect(sentRequests()).toEqual([
            { type: 'create', data: ['thematic', 'event'] },
            {
                type: 'update',
                data: ['thematic', 'event', 'facility', 'orgUnit'],
            },
        ])
    })

    it('keeps a later change when an earlier save fails', async () => {
        let failFirstSave
        mockEngine.mutate.mockImplementationOnce(
            () => new Promise((resolve, reject) => (failFirstSave = reject))
        )
        const { result, store } = renderWithPins(loaded(['thematic']))

        act(() => result.current.togglePin('event'))
        await waitFor(() => expect(mockEngine.mutate).toHaveBeenCalled())
        act(() => result.current.togglePin('facility'))
        await act(async () => failFirstSave(httpError(500)))

        await waitFor(() =>
            expect(store.getState().pinnedLayerSources).toEqual(
                loaded(['thematic', 'event', 'facility'])
            )
        )
        expect(mockAlerts[SAVE_ERROR].show).toHaveBeenCalled()
    })

    it('ignores pin changes until the pins are loaded', () => {
        const { result } = renderWithPins(null)

        act(() => result.current.togglePin('event'))

        expect(result.current.pinnedIds).toEqual([
            'thematic',
            'event',
            'trackedEntity',
            'facility',
            'orgUnit',
        ])
        expect(mockEngine.mutate).not.toHaveBeenCalled()
    })

    it('refuses pin changes with an alert when the pins could not be loaded', () => {
        const { result } = renderWithPins({
            ids: ['thematic'],
            loadFailed: true,
        })

        act(() => result.current.togglePin('event'))

        expect(result.current.pinnedIds).toEqual(['thematic'])
        expect(mockAlerts[LOAD_ERROR].show).toHaveBeenCalled()
        expect(mockEngine.mutate).not.toHaveBeenCalled()
    })
})
