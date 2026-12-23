import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { useCachedData } from '../components/cachedDataProvider/CachedDataProvider.jsx'
import { addExternalLayerDetails } from '../util/external.js'
import {
    excludeDisabledLayerSources,
    groupLayerSources,
    includeEarthEngineLayers,
} from '../util/layerSources.js'

// DHIS2 layer types and external layers, turned off or not
export const useDefaultLayerSources = () => {
    const { defaultLayerSources } = useCachedData()
    const externalLayerDetails = useSelector(
        (state) => state.externalLayerDetails
    )

    return useMemo(
        () =>
            defaultLayerSources.map((layerSource) =>
                addExternalLayerDetails(
                    layerSource,
                    externalLayerDetails[layerSource.config?.id]
                )
            ),
        [defaultLayerSources, externalLayerDetails]
    )
}

const useAvailableLayerSources = () => {
    const defaultLayerSources = useDefaultLayerSources()
    const managedLayerSources = useSelector((state) => state.layerSources?.ids)
    const disabledLayerSources = useSelector(
        (state) => state.disabledLayerSources?.ids
    )

    // Earth Engine layers go in after the layer types, counted before any is left out
    return useMemo(
        () =>
            groupLayerSources(
                excludeDisabledLayerSources(
                    includeEarthEngineLayers(
                        defaultLayerSources,
                        managedLayerSources
                    ),
                    disabledLayerSources
                )
            ),
        [defaultLayerSources, managedLayerSources, disabledLayerSources]
    )
}

export default useAvailableLayerSources
