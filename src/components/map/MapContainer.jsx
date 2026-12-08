import PropTypes from 'prop-types'
import React, { useCallback } from 'react'
import { useSelector, useDispatch, useStore } from 'react-redux'
import { setAggregations } from '../../actions/aggregations.js'
import { setActiveTimelinePeriod } from '../../actions/dataTable.js'
import { highlightFeature, setFeatureProfile } from '../../actions/feature.js'
import { openContextMenu, closeCoordinatePopup } from '../../actions/map.js'
import useBasemapConfig from '../../hooks/useBasemapConfig.js'
import useDebouncedHighlightFeature from '../../hooks/useDebouncedHighlightFeature.js'
import { keepsHighlightWhenHoverEnds } from '../../util/map.js'
import MapLoadingMask from './MapLoadingMask.jsx'
import MapName from './MapName.jsx'
import MapView from './MapView.jsx'

const MapContainer = ({ resizeCount, setMap }) => {
    const { basemap, coordinatePopup, mapViews, bounds } = useSelector(
        (state) => state.map
    )
    const interpretationModalOpen = useSelector(
        (state) => !!state.interpretation.id
    )
    const feature = useSelector((state) => state.feature)
    const { layersSorting } = useSelector((state) => state.ui)
    const basemapConfig = useBasemapConfig(basemap)
    const dispatch = useDispatch()

    // Read when the debounced clear fires, after a pop-up may have set its highlight
    const store = useStore()
    const dispatchHighlightFeature = useCallback(
        (payload) => {
            if (
                !payload &&
                keepsHighlightWhenHoverEnds(store.getState().feature)
            ) {
                return
            }
            dispatch(highlightFeature(payload))
        },
        [dispatch, store]
    )
    const debouncedHighlightFeature = useDebouncedHighlightFeature(
        dispatchHighlightFeature
    )

    const loadedMapViews = mapViews.filter((layer) => layer.isLoaded)
    const isLoading = loadedMapViews.length !== mapViews.length

    return (
        <>
            <MapName />
            <MapView
                isPlugin={false}
                basemap={basemapConfig}
                layers={loadedMapViews}
                bounds={bounds}
                feature={feature}
                highlightFeature={debouncedHighlightFeature}
                openContextMenu={(config) => dispatch(openContextMenu(config))}
                coordinatePopup={coordinatePopup}
                interpretationModalOpen={interpretationModalOpen}
                closeCoordinatePopup={() => dispatch(closeCoordinatePopup())}
                setAggregations={(data) => dispatch(setAggregations(data))}
                setFeatureProfile={(val) => dispatch(setFeatureProfile(val))}
                setActiveTimelinePeriod={(period) =>
                    dispatch(setActiveTimelinePeriod(period))
                }
                resizeCount={resizeCount}
                setMapObject={setMap}
                layersSorting={layersSorting}
            />
            {isLoading && <MapLoadingMask />}
        </>
    )
}

MapContainer.propTypes = {
    resizeCount: PropTypes.number.isRequired,
    setMap: PropTypes.func.isRequired,
}

export default MapContainer
