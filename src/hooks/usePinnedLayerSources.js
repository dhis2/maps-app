import { useAlert, useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setPinnedLayerSources } from '../actions/layerSources.js'
import { ALERT_CRITICAL } from '../constants/alerts.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_PINNED_LAYER_SOURCES,
} from '../constants/settings.js'
import {
    DEFAULT_PINNED_LAYER_SOURCE_IDS,
    movePinnedId,
    togglePinnedId,
} from '../util/layerSources.js'

const resourcePinnedLayerSources = `userDataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_PINNED_LAYER_SOURCES}`

// One save at a time, so an older save never overwrites a newer one
let saveQueue = Promise.resolve()

// The data store request only: create the key the first time, update it afterwards
const writePins = async (engine, { ids, stored }) => {
    const mutate = (type) =>
        engine.mutate({ resource: resourcePinnedLayerSources, type, data: ids })
    if (stored) {
        return mutate('update')
    }
    try {
        return await mutate('create')
    } catch (error) {
        // Created in the meantime, for example from another tab
        if (error.details?.httpStatusCode !== 409) {
            throw error
        }
        return mutate('update')
    }
}

// One turn of the save queue: sends the pins shown when it starts, then marks them saved or undoes them
const savePins = async ({ engine, dispatch, getState, onError }) => {
    const pinned = getState().pinnedLayerSources
    if (pinned.ids === pinned.savedIds) {
        return
    }
    try {
        await writePins(engine, pinned)
        dispatch(
            setPinnedLayerSources({
                ...getState().pinnedLayerSources,
                savedIds: pinned.ids,
                stored: true,
            })
        )
    } catch {
        const latest = getState().pinnedLayerSources
        // A later change is sent by the next save
        if (latest.ids === pinned.ids) {
            dispatch(setPinnedLayerSources({ ...latest, ids: latest.savedIds }))
        }
        onError()
    }
}

const usePinnedLayerSources = () => {
    const engine = useDataEngine()
    const dispatch = useDispatch()
    const pinnedIds = useSelector((state) => state.pinnedLayerSources?.ids)
    const saveErrorAlert = useAlert(
        i18n.t('Pinned layers could not be saved'),
        ALERT_CRITICAL
    )
    const loadErrorAlert = useAlert(
        i18n.t(
            'Pinned layers could not be loaded. Reload the page to try again.'
        ),
        ALERT_CRITICAL
    )

    // Shown at once, undone if saving fails
    const changePins = useCallback(
        (getIds) =>
            dispatch((dispatch, getState) => {
                const pinned = getState().pinnedLayerSources
                if (!pinned) {
                    return
                }
                if (pinned.loadFailed) {
                    loadErrorAlert.show()
                    return
                }
                dispatch(
                    setPinnedLayerSources({
                        ...pinned,
                        ids: getIds(pinned.ids),
                    })
                )
                saveQueue = saveQueue.then(() =>
                    savePins({
                        engine,
                        dispatch,
                        getState,
                        onError: saveErrorAlert.show,
                    })
                )
            }),
        [engine, dispatch, saveErrorAlert, loadErrorAlert]
    )

    const togglePin = useCallback(
        (id) => changePins((ids) => togglePinnedId(ids, id)),
        [changePins]
    )

    const movePin = useCallback(
        (id, targetId) => changePins((ids) => movePinnedId(ids, id, targetId)),
        [changePins]
    )

    return {
        pinnedIds: pinnedIds ?? DEFAULT_PINNED_LAYER_SOURCE_IDS,
        togglePin,
        movePin,
    }
}

export default usePinnedLayerSources
