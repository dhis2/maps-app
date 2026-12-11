import { renderHook, waitFor } from '@testing-library/react'
import { setPinnedLayerSources } from '../../../actions/layerSources.js'
import { earthEngineLayersUpdates } from '../../../constants/earthEngineLayers/index.js'
import { DEFAULT_PINNED_LAYER_SOURCE_IDS } from '../../../util/layerSources.js'
import { useLoadPinnedLayerSources } from '../useLoadPinnedLayerSources.js'

const mockDispatch = jest.fn()
let mockEngine

jest.mock('react-redux', () => ({
    useDispatch: () => mockDispatch,
}))

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => mockEngine,
}))

jest.mock('loglevel', () => ({ error: jest.fn() }))

const httpError = (httpStatusCode) =>
    Object.assign(new Error(String(httpStatusCode)), {
        details: { httpStatusCode },
    })

const setupEngine = (answer) => {
    mockEngine = { query: jest.fn(answer) }
}

describe('useLoadPinnedLayerSources', () => {
    beforeEach(() => {
        mockDispatch.mockClear()
    })

    it('loads the pins of the current user from their user data store', async () => {
        setupEngine(() =>
            Promise.resolve({ pinned: ['thematic', 'elevation'] })
        )
        renderHook(() => useLoadPinnedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setPinnedLayerSources({
                    ids: ['thematic', 'elevation'],
                    savedIds: ['thematic', 'elevation'],
                    stored: true,
                })
            )
        )
        expect(mockEngine.query).toHaveBeenCalledWith({
            pinned: {
                resource:
                    'userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES',
            },
        })
    })

    it('pins the layer types for users who never changed their pins', async () => {
        setupEngine(() => Promise.reject(httpError(404)))
        renderHook(() => useLoadPinnedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setPinnedLayerSources({
                    ids: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                    savedIds: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                    stored: false,
                })
            )
        )
    })

    it('keeps pins of Earth Engine datasets renamed by an app update', async () => {
        const [oldId, newId] = Object.entries(earthEngineLayersUpdates)[0]
        setupEngine(() => Promise.resolve({ pinned: [oldId] }))
        renderHook(() => useLoadPinnedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setPinnedLayerSources({
                    ids: [newId],
                    savedIds: [newId],
                    stored: true,
                })
            )
        )
    })

    it('shows the default pins and marks them failed when the server fails, so stored pins are not overwritten', async () => {
        setupEngine(() => Promise.reject(httpError(500)))
        renderHook(() => useLoadPinnedLayerSources())

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                setPinnedLayerSources({
                    ids: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                    loadFailed: true,
                })
            )
        )
    })
})
