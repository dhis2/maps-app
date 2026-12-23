import { setManagedLayerSources } from '../../actions/layerSources.js'
import {
    earthEngineLayersUpdates,
    earthEngineLayersIds,
    earthEngineLayersDefaultIds,
} from '../../constants/earthEngineLayers/index.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_MANAGED_LAYER_SOURCES,
} from '../../constants/settings.js'
import {
    loadLayerSourceIds,
    useLoadLayerSourceIds,
} from './useLoadLayerSourceIds.js'

const resourceManagedLayerSources = `dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`

const NO_LAYER_SOURCES = []

const applyUpdates = (currentIds) => {
    const hasUpdates = currentIds.some((id) => id in earthEngineLayersUpdates)
    if (!hasUpdates) {
        return { ids: currentIds, changed: false }
    }
    const updatedIds = currentIds.map(
        (id) => earthEngineLayersUpdates[id] || id
    )
    return { ids: updatedIds, changed: true }
}

const loadManagedLayerSources = async (engine) => {
    const defaultIds = earthEngineLayersDefaultIds()
    const { ids, stored } = await loadLayerSourceIds(engine, {
        resource: resourceManagedLayerSources,
        defaultIds,
        parse: (storedIds) => storedIds,
    })

    const write = async (type, data) => {
        await engine.mutate({
            resource: resourceManagedLayerSources,
            type,
            data,
        })
        return { ids: data, savedIds: data, stored: true }
    }

    // Stored at once, so defaults added by later app versions stay off
    if (!stored) {
        return write('create', defaultIds)
    }
    if (!Array.isArray(ids)) {
        return write('update', defaultIds)
    }

    const { ids: updatedIds, changed } = applyUpdates(ids)
    const validIds = earthEngineLayersIds().filter((id) =>
        updatedIds.includes(id)
    )
    return changed
        ? write('update', validIds)
        : { ids: validIds, savedIds: validIds, stored: true }
}

export const useLoadManagedLayerSources = () =>
    useLoadLayerSourceIds({
        load: loadManagedLayerSources,
        set: setManagedLayerSources,
        fallbackIds: NO_LAYER_SOURCES,
    })
