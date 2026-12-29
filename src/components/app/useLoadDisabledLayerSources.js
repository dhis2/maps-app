import { setDisabledLayerSources } from '../../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_DISABLED_LAYER_SOURCES,
} from '../../constants/settings.js'
import { getStoredDisabledIds } from '../../util/layerSources.js'
import {
    loadLayerSourceIds,
    useLoadLayerSourceIds,
} from './useLoadLayerSourceIds.js'

const resourceDisabledLayerSources = `dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_DISABLED_LAYER_SOURCES}`

const NO_LAYER_SOURCES = []

// No key until an admin turns a layer source off
const loadDisabledLayerSources = (engine) =>
    loadLayerSourceIds(engine, {
        resource: resourceDisabledLayerSources,
        defaultIds: NO_LAYER_SOURCES,
        parse: getStoredDisabledIds,
    })

export const useLoadDisabledLayerSources = () =>
    useLoadLayerSourceIds({
        load: loadDisabledLayerSources,
        set: setDisabledLayerSources,
        fallbackIds: NO_LAYER_SOURCES,
    })
