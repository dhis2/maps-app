import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { useCachedData } from '../components/cachedDataProvider/CachedDataProvider.jsx'
import { addExternalLayerDetails } from '../util/external.js'
import {
    groupLayerSources,
    includeEarthEngineLayers,
} from '../util/layerSources.js'

const useAvailableLayerSources = () => {
    const { defaultLayerSources } = useCachedData()
    const managedLayerSources = useSelector((state) => state.layerSources?.ids)
    const externalLayerDetails = useSelector(
        (state) => state.externalLayerDetails
    )

    return useMemo(
        () =>
            groupLayerSources(
                includeEarthEngineLayers(
                    defaultLayerSources.map((layerSource) =>
                        addExternalLayerDetails(
                            layerSource,
                            externalLayerDetails[layerSource.config?.id]
                        )
                    ),
                    managedLayerSources
                )
            ),
        [defaultLayerSources, managedLayerSources, externalLayerDetails]
    )
}

export default useAvailableLayerSources
