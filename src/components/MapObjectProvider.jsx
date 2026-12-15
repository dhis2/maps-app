import PropTypes from 'prop-types'
import React, { createContext, useContext, useMemo, useState } from 'react'

// The maps-gl map, for components outside the map that move it
export const MapObjectCtx = createContext(null)

const MapObjectProvider = ({ children }) => {
    const [map, setMap] = useState()
    const value = useMemo(() => ({ map, setMap }), [map])

    return (
        <MapObjectCtx.Provider value={value}>{children}</MapObjectCtx.Provider>
    )
}

MapObjectProvider.propTypes = {
    children: PropTypes.node.isRequired,
}

export default MapObjectProvider

export const useMapObject = () => useContext(MapObjectCtx)
