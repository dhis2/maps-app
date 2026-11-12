import { render, screen, act } from '@testing-library/react'
import React from 'react'
import MapObjectProvider, { useMapObject } from '../MapObjectProvider.jsx'

let setMapFromMap

const MapSide = () => {
    setMapFromMap = useMapObject().setMap
    return null
}

const TableSide = () => {
    const { map } = useMapObject()
    return <span>{map ? map.name : 'no map'}</span>
}

describe('MapObjectProvider', () => {
    test('shares the map MapPosition sets with components outside the map', () => {
        render(
            <MapObjectProvider>
                <MapSide />
                <TableSide />
            </MapObjectProvider>
        )
        expect(screen.getByText('no map')).toBeInTheDocument()

        act(() => setMapFromMap({ name: 'maps-gl map' }))

        expect(screen.getByText('maps-gl map')).toBeInTheDocument()
    })
})
