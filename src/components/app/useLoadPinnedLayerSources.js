import { setPinnedLayerSources } from '../../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_PINNED_LAYER_SOURCES,
} from '../../constants/settings.js'
import {
    DEFAULT_PINNED_LAYER_SOURCE_IDS,
    getStoredPinnedIds,
} from '../../util/layerSources.js'
import {
    loadLayerSourceIds,
    useLoadLayerSourceIds,
} from './useLoadLayerSourceIds.js'

const resourcePinnedLayerSources = `userDataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_PINNED_LAYER_SOURCES}`

// Users who never changed their pins have no key
const loadPinnedLayerSources = (engine) =>
    loadLayerSourceIds(engine, {
        resource: resourcePinnedLayerSources,
        defaultIds: DEFAULT_PINNED_LAYER_SOURCE_IDS,
        parse: getStoredPinnedIds,
    })

export const useLoadPinnedLayerSources = () =>
    useLoadLayerSourceIds({
        load: loadPinnedLayerSources,
        set: setPinnedLayerSources,
        fallbackIds: DEFAULT_PINNED_LAYER_SOURCE_IDS,
    })
