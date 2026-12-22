import turfBbox from '@turf/bbox'
import { poleOfInaccessibility } from '../components/map/MapApi.js'
import { DURATION_DEFAULT, PADDING_DEFAULT } from '../constants/layers.js'
import {
    GEO_TYPE_MULTIPOLYGON,
    GEO_TYPE_POINT,
    GEO_TYPE_POLYGON,
} from './geojson.js'

const LABELLED_GEOMETRIES = new Set([
    GEO_TYPE_POINT,
    GEO_TYPE_POLYGON,
    GEO_TYPE_MULTIPOLYGON,
])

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

// Where a popup on a fitted feature goes: on the point, or where a polygon's label and bubble are drawn
export const getPopupPosition = (geometry) =>
    LABELLED_GEOMETRIES.has(geometry?.type) && geometry.coordinates?.length
        ? poleOfInaccessibility(geometry)
        : null
