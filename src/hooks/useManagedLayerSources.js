import i18n from '@dhis2/d2-i18n'
import { useCallback } from 'react'
import { setManagedLayerSources } from '../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_MANAGED_LAYER_SOURCES,
} from '../constants/settings.js'
import useLayerSourceIds from './useLayerSourceIds.js'

const resourceManagedLayerSources = `dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`

const selectManagedLayerSources = (state) => state.layerSources

const useManagedLayerSources = () => {
    const { ids, changeIds } = useLayerSourceIds({
        resource: resourceManagedLayerSources,
        select: selectManagedLayerSources,
        set: setManagedLayerSources,
        saveErrorMessage: i18n.t('Layer source changes could not be saved'),
        loadErrorMessage: i18n.t(
            'Layer sources could not be loaded. Reload the page to try again.'
        ),
    })

    const showLayerSource = useCallback(
        (layerId) =>
            changeIds((ids) =>
                ids.includes(layerId) ? ids : [...ids, layerId]
            ),
        [changeIds]
    )

    const hideLayerSource = useCallback(
        (layerId) => changeIds((ids) => ids.filter((id) => id !== layerId)),
        [changeIds]
    )

    // Of the given datasets, only the shown ones stay available
    const setShownLayerSources = useCallback(
        (layerIds, shownIds) =>
            changeIds((ids) => [
                ...ids.filter((id) => !layerIds.includes(id)),
                ...shownIds,
            ]),
        [changeIds]
    )

    return {
        managedLayerSources: ids ?? [],
        showLayerSource,
        hideLayerSource,
        setShownLayerSources,
    }
}

export default useManagedLayerSources
