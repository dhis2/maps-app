import { useDataEngine } from '@dhis2/app-runtime'
import log from 'loglevel'
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { setPinnedLayerSources } from '../../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_PINNED_LAYER_SOURCES,
} from '../../constants/settings.js'
import {
    DEFAULT_PINNED_LAYER_SOURCE_IDS,
    getStoredPinnedIds,
} from '../../util/layerSources.js'

const resourcePinnedLayerSources = `userDataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_PINNED_LAYER_SOURCES}`

const loadPinnedLayerSources = async (engine) => {
    try {
        const { pinned } = await engine.query({
            pinned: { resource: resourcePinnedLayerSources },
        })
        const ids = getStoredPinnedIds(pinned)
        return { ids, savedIds: ids, stored: true }
    } catch (error) {
        // Users who never changed their pins have no key
        if (error.details?.httpStatusCode === 404) {
            return {
                ids: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                savedIds: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                stored: false,
            }
        }
        throw error
    }
}

export const useLoadPinnedLayerSources = () => {
    const engine = useDataEngine()
    const dispatch = useDispatch()

    useEffect(() => {
        let cancelled = false

        loadPinnedLayerSources(engine)
            .then((pinned) => {
                if (!cancelled) {
                    dispatch(setPinnedLayerSources(pinned))
                }
            })
            .catch((error) => {
                log.error('Failed to load pinned layer sources', error)
                // Pin changes are refused, so the stored pins are not overwritten
                if (!cancelled) {
                    dispatch(
                        setPinnedLayerSources({
                            ids: DEFAULT_PINNED_LAYER_SOURCE_IDS,
                            loadFailed: true,
                        })
                    )
                }
            })

        return () => {
            cancelled = true
        }
    }, [engine, dispatch])
}
