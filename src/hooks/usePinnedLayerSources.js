import i18n from '@dhis2/d2-i18n'
import { useCallback } from 'react'
import { setPinnedLayerSources } from '../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_PINNED_LAYER_SOURCES,
} from '../constants/settings.js'
import {
    DEFAULT_PINNED_LAYER_SOURCE_IDS,
    movePinnedId,
    togglePinnedId,
} from '../util/layerSources.js'
import useLayerSourceIds from './useLayerSourceIds.js'

const resourcePinnedLayerSources = `userDataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_PINNED_LAYER_SOURCES}`

const selectPinnedLayerSources = (state) => state.pinnedLayerSources

const usePinnedLayerSources = () => {
    const { ids, changeIds } = useLayerSourceIds({
        resource: resourcePinnedLayerSources,
        select: selectPinnedLayerSources,
        set: setPinnedLayerSources,
        saveErrorMessage: i18n.t('Pinned layers could not be saved'),
        loadErrorMessage: i18n.t(
            'Pinned layers could not be loaded. Reload the page to try again.'
        ),
    })

    const togglePin = useCallback(
        (id) => changeIds((ids) => togglePinnedId(ids, id)),
        [changeIds]
    )

    const movePin = useCallback(
        (id, targetId) => changeIds((ids) => movePinnedId(ids, id, targetId)),
        [changeIds]
    )

    return {
        pinnedIds: ids ?? DEFAULT_PINNED_LAYER_SOURCE_IDS,
        togglePin,
        movePin,
    }
}

export default usePinnedLayerSources
