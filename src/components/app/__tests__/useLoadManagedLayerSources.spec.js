import { renderHook, waitFor } from '@testing-library/react'
import { setManagedLayerSources } from '../../../actions/layerSources.js'
import {
    earthEngineLayersIds,
    earthEngineLayersDefaultIds,
    earthEngineLayersUpdates,
} from '../../../constants/earthEngineLayers/index.js'
import { useLoadManagedLayerSources } from '../useLoadManagedLayerSources.js'

const mockDispatch = jest.fn()
let mockEngine

jest.mock('react-redux', () => ({
    useDispatch: () => mockDispatch,
}))

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => mockEngine,
}))

jest.mock('loglevel', () => ({ error: jest.fn() }))

const RESOURCE = 'dataStore/DHIS2_MAPS_APP_CORE/MANAGED_LAYER_SOURCES'
const defaultIds = earthEngineLayersDefaultIds()

const httpError = (httpStatusCode) =>
    Object.assign(new Error(String(httpStatusCode)), {
        details: { httpStatusCode },
    })

const setupEngine = (answer, mutate = () => Promise.resolve({})) => {
    mockEngine = { query: jest.fn(answer), mutate: jest.fn(mutate) }
}

const loaded = (ids) =>
    setManagedLayerSources({ ids, savedIds: ids, stored: true })

describe('useLoadManagedLayerSources', () => {
    beforeEach(() => {
        mockDispatch.mockClear()
    })

    it('queries the key once on mount, not on every render', async () => {
        setupEngine(() => Promise.resolve({ ids: defaultIds }))
        const { rerender } = renderHook(() => useLoadManagedLayerSources())

        // Force several re-renders, as App does on any redux state change
        rerender()
        rerender()
        rerender()

        await waitFor(() => expect(mockDispatch).toHaveBeenCalled())
        expect(mockEngine.query).toHaveBeenCalledTimes(1)
        expect(mockEngine.query).toHaveBeenCalledWith({
            ids: { resource: RESOURCE },
        })
    })

    it('creates the key with the default layers when it is missing', async () => {
        setupEngine(() => Promise.reject(httpError(404)))
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(loaded(defaultIds))
        )
        expect(mockEngine.mutate).toHaveBeenCalledTimes(1)
        expect(mockEngine.mutate).toHaveBeenCalledWith({
            resource: RESOURCE,
            type: 'create',
            data: defaultIds,
        })
    })

    it('loads the stored ids without writing when there are no updates', async () => {
        const expectedValidIds = earthEngineLayersIds().filter((id) =>
            defaultIds.includes(id)
        )
        setupEngine(() => Promise.resolve({ ids: defaultIds }))
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(loaded(expectedValidIds))
        )
        expect(mockEngine.mutate).not.toHaveBeenCalled()
    })

    it('leaves out ids of layers the app does not know, without writing', async () => {
        const [knownId] = defaultIds
        setupEngine(() =>
            Promise.resolve({ ids: [knownId, 'invalid_source_id'] })
        )
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(loaded([knownId]))
        )
        expect(mockEngine.mutate).not.toHaveBeenCalled()
    })

    it('writes back ids renamed by an app update', async () => {
        const stored = Object.keys(earthEngineLayersUpdates)
        const updatedIds = stored.map(
            (id) => earthEngineLayersUpdates[id] || id
        )
        const expectedValidIds = earthEngineLayersIds().filter((id) =>
            updatedIds.includes(id)
        )
        setupEngine(() => Promise.resolve({ ids: stored }))
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(loaded(expectedValidIds))
        )
        expect(mockEngine.mutate).toHaveBeenCalledTimes(1)
        expect(mockEngine.mutate).toHaveBeenCalledWith({
            resource: RESOURCE,
            type: 'update',
            data: expectedValidIds,
        })
    })

    it('resets the key to the default layers when it does not hold a list', async () => {
        setupEngine(() => Promise.resolve({ ids: {} }))
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(loaded(defaultIds))
        )
        expect(mockEngine.mutate).toHaveBeenCalledTimes(1)
        expect(mockEngine.mutate).toHaveBeenCalledWith({
            resource: RESOURCE,
            type: 'update',
            data: defaultIds,
        })
    })

    it('shows no Earth Engine layers and refuses changes when the server fails, so the stored list is not overwritten', async () => {
        setupEngine(() => Promise.reject(httpError(500)))
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setManagedLayerSources({ ids: [], loadFailed: true })
            )
        )
        expect(mockEngine.mutate).not.toHaveBeenCalled()
    })

    it('refuses changes when the default layers could not be written', async () => {
        setupEngine(
            () => Promise.reject(httpError(404)),
            () => Promise.reject(httpError(403))
        )
        renderHook(() => useLoadManagedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setManagedLayerSources({ ids: [], loadFailed: true })
            )
        )
    })
})
