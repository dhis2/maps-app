import { renderHook, act, waitFor } from '@testing-library/react'
import { fetchCollections } from '../../util/openGeoService.js'
import useOpenGeoService from '../useOpenGeoService.js'

const mockEngine = { query: jest.fn(), mutate: jest.fn() }

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: () => mockEngine,
}))

jest.mock('../../util/openGeoService.js', () => ({
    ...jest.requireActual('../../util/openGeoService.js'),
    fetchCollections: jest.fn(),
}))

// The hook keeps the settings it loads in its module: both tests start from none enabled
describe('useOpenGeoService', () => {
    beforeEach(() => {
        mockEngine.query.mockResolvedValue({
            settings: { url: 'http://ocs', enabled: [] },
        })
        mockEngine.mutate.mockResolvedValue({})
    })

    it('contacts the instance only for the datasets made available', async () => {
        fetchCollections.mockReset().mockResolvedValue([])

        const { result } = renderHook(() => useOpenGeoService())
        await waitFor(() => expect(result.current.url).toBe('http://ocs'))
        expect(fetchCollections).not.toHaveBeenCalled()

        // The administrator choosing them sees every dataset
        renderHook(() => useOpenGeoService({ all: true }))
        await waitFor(() =>
            expect(fetchCollections).toHaveBeenCalledWith(
                'http://ocs',
                undefined
            )
        )
    })

    it('keeps both of two quick changes', async () => {
        fetchCollections.mockReset().mockResolvedValue([])

        const { result } = renderHook(() => useOpenGeoService())
        await waitFor(() => expect(result.current.url).toBe('http://ocs'))
        await act(() =>
            Promise.all([
                result.current.setVisibility('a', true),
                result.current.setVisibility('b', true),
            ])
        )

        expect(mockEngine.mutate).toHaveBeenLastCalledWith(
            expect.objectContaining({
                data: { url: 'http://ocs', enabled: ['a', 'b'] },
            })
        )
        expect(fetchCollections).toHaveBeenLastCalledWith('http://ocs', [
            'a',
            'b',
        ])
    })
})
