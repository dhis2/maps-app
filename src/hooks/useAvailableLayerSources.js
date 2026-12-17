import { useSelector } from 'react-redux'
import { useCachedData } from '../components/cachedDataProvider/CachedDataProvider.jsx'
import {
    groupLayerSources,
    includeEarthEngineLayers,
} from '../util/layerSources.js'

const useAvailableLayerSources = () => {
    const { defaultLayerSources } = useCachedData()
    const managedLayerSources = useSelector((state) => state.layerSources)

    return groupLayerSources(
        includeEarthEngineLayers(defaultLayerSources, managedLayerSources)
    )
}

export default useAvailableLayerSources
