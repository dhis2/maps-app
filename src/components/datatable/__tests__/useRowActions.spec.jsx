import { renderHook } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    FEATURE_PROFILE_SET,
    ORGANISATION_UNIT_PROFILE_SET,
} from '../../../constants/actionTypes.js'
import { MAP_EVENT_FEATURE_FIT } from '../../../constants/dataTable.js'
import { useMapObject } from '../../MapObjectProvider.jsx'
import { useRowActions } from '../useRowActions.js'

jest.mock('../../MapObjectProvider.jsx', () => ({
    useMapObject: jest.fn(),
}))
jest.mock('../../map/MapApi.js', () => ({
    poleOfInaccessibility: jest.fn((geometry) => geometry.coordinates),
}))

const mockStore = configureMockStore()

const feature = (id) => ({
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [-11, 8] },
    properties: { id, name: 'Bo' },
})

const renderActions = (layer) => {
    const store = mockStore({})
    const map = {
        fitBounds: jest.fn(),
        fire: jest.fn(),
        getMapGL: () => ({ getBearing: () => 0, getZoom: () => 6 }),
    }
    useMapObject.mockReturnValue({ map })
    const { result } = renderHook(() => useRowActions(layer, 'SPACE'), {
        wrapper: ({ children }) => (
            <Provider store={store}>{children}</Provider>
        ),
    })
    return { actions: result.current, store, map }
}

describe('useRowActions', () => {
    test('zooms to the row’s feature', () => {
        const { actions, map } = renderActions({
            layer: 'thematic',
            data: [feature('bo'), feature('kono')],
        })

        actions.zoomTo('bo')

        expect(map.fitBounds).toHaveBeenCalledWith(
            [
                [-11, 8],
                [-11, 8],
            ],
            expect.any(Object)
        )
    })

    test('tells the map where the zoomed feature is, so a popup open on it can move there', () => {
        const { actions, map } = renderActions({
            id: 'layer-1',
            layer: 'thematic',
            data: [feature('bo'), feature('kono')],
        })

        actions.zoomTo('bo')

        expect(map.fire).toHaveBeenCalledWith(MAP_EVENT_FEATURE_FIT, {
            layerId: 'layer-1',
            featureId: 'bo',
            coordinates: [-11, 8],
        })
    })

    test('can zoom only to rows drawn on the map, not to those without coordinates', () => {
        const { actions } = renderActions({
            layer: 'facility',
            data: [feature('bo')],
        })

        expect(actions.canZoomTo('bo')).toBe(true)
        expect(actions.canZoomTo('noCoordinates')).toBe(false)
    })

    test('opens the org unit profile of an org unit row', () => {
        const { actions, store } = renderActions({
            layer: 'thematic',
            data: [feature('bo')],
        })

        actions.openProfile('bo')

        expect(store.getActions()).toEqual([
            { type: ORGANISATION_UNIT_PROFILE_SET, payload: 'bo' },
        ])
    })

    test('opens the feature profile of a GeoJSON URL row', () => {
        const { actions, store } = renderActions({
            layer: 'geoJsonUrl',
            name: 'Health facilities',
            data: [feature('f1')],
        })

        actions.openProfile('f1')

        expect(store.getActions()).toEqual([
            expect.objectContaining({ type: FEATURE_PROFILE_SET }),
        ])
    })

    test('event rows have no profile', () => {
        const { actions } = renderActions({ layer: 'event', data: [] })

        expect(actions.openProfile).toBeUndefined()
    })
})
