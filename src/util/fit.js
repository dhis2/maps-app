import turfBbox from '@turf/bbox'
import { DURATION_DEFAULT, PADDING_DEFAULT } from '../constants/layers.js'

// In the [[west, south], [east, north]] form that map.fitBounds takes
export const getFeaturesBounds = (features) => {
    const withGeometry = features.filter((f) => f.geometry)
    if (!withGeometry.length) {
        return null
    }

    const [minLng, minLat, maxLng, maxLat] = turfBbox({
        type: 'FeatureCollection',
        features: withGeometry,
    })

    if (!Number.isFinite(minLng)) {
        return null
    }

    return [
        [minLng, minLat],
        [maxLng, maxLat],
    ]
}

// Close enough to see a small feature, far enough to keep the town around it
const FIT_MAX_ZOOM = 15

// Takes any number of features, so later actions can fit several at once.
// A map already closer than FIT_MAX_ZOOM keeps its zoom, so the fit never zooms out to a small feature
export const fitFeatures = (map, features) => {
    const bounds = getFeaturesBounds(features)
    if (!bounds) {
        return
    }

    const mapgl = map.getMapGL()
    map.fitBounds(bounds, {
        padding: PADDING_DEFAULT,
        duration: DURATION_DEFAULT,
        essential: true,
        maxZoom: Math.max(FIT_MAX_ZOOM, mapgl.getZoom()),
        bearing: mapgl.getBearing(),
    })
}
