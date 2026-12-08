import { useCallback, useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { setFeatureProfile } from '../../actions/feature.js'
import { setOrgUnitProfile } from '../../actions/orgUnits.js'
import { MAP_EVENT_FEATURE_FIT } from '../../constants/dataTable.js'
import { EVENT_LAYER, GEOJSON_URL_LAYER } from '../../constants/layers.js'
import { buildFeatureIndex } from '../../util/dataTable.js'
import { fitFeatures, getPopupPosition } from '../../util/fit.js'
import { getGeojsonFeatureProfile } from '../../util/geojson.js'
import { useMapObject } from '../MapObjectProvider.jsx'

// What a row's actions do, by the id of the row's feature
export const useRowActions = (layer, keyAnalysisDigitGroupSeparator) => {
    const dispatch = useDispatch()
    const { map } = useMapObject()
    const featureById = useMemo(
        () => buildFeatureIndex(layer.data),
        [layer.data]
    )

    // Rows without coordinates have no feature on the map to zoom to
    const canZoomTo = useCallback(
        (id) => !!featureById.get(id)?.geometry,
        [featureById]
    )

    const zoomTo = useCallback(
        (id) => {
            const feature = featureById.get(id)
            if (!map || !feature) {
                return
            }
            fitFeatures(map, [feature])
            const coordinates = getPopupPosition(feature.geometry)
            if (coordinates) {
                map.fire(MAP_EVENT_FEATURE_FIT, {
                    layerId: layer.id,
                    featureId: id,
                    coordinates,
                })
            }
        },
        [map, featureById, layer.id]
    )

    const openGeoJsonProfile = useCallback(
        (id) =>
            dispatch(
                setFeatureProfile(
                    getGeojsonFeatureProfile(
                        featureById.get(id),
                        layer.name,
                        keyAnalysisDigitGroupSeparator
                    )
                )
            ),
        [dispatch, featureById, layer.name, keyAnalysisDigitGroupSeparator]
    )

    const openOrgUnitProfile = useCallback(
        (id) => dispatch(setOrgUnitProfile(id)),
        [dispatch]
    )

    // Events have no profile
    const openProfileByLayer = {
        [EVENT_LAYER]: undefined,
        [GEOJSON_URL_LAYER]: openGeoJsonProfile,
    }
    const openProfile =
        layer.layer in openProfileByLayer
            ? openProfileByLayer[layer.layer]
            : openOrgUnitProfile

    return { canZoomTo, zoomTo, openProfile }
}
