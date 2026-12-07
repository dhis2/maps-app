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

const usePinnedLayerSources = () => {
    const engine = useDataEngine()
    const dispatch = useDispatch()
    const pinned = useSelector((state) => state.pinnedLayerSources)
    const saveErrorAlert = useAlert(
        i18n.t('Pinned layers could not be saved'),
        ALERT_CRITICAL
    )

    // Shown at once, undone if saving fails
    const changePins = useCallback(
        (getIds) => {
            if (!pinned) {
                return
            }
            const ids = getIds(pinned.ids)
            dispatch(setPinnedLayerSources({ ids, stored: true }))
            engine
                .mutate({
                    resource: resourcePinnedLayerSources,
                    type: pinned.stored ? 'update' : 'create',
                    data: ids,
                })
                .catch(() => {
                    dispatch(setPinnedLayerSources(pinned))
                    saveErrorAlert.show()
                })
        },
        [engine, dispatch, pinned, saveErrorAlert]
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
        pinnedIds: pinned?.ids ?? DEFAULT_PINNED_LAYER_SOURCE_IDS,
        togglePin,
        movePin,
    }
}

export default usePinnedLayerSources
