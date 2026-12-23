import i18n from '@dhis2/d2-i18n'
import { useCallback } from 'react'
import { setDisabledLayerSources } from '../actions/layerSources.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_DISABLED_LAYER_SOURCES,
} from '../constants/settings.js'
import useLayerSourceIds from './useLayerSourceIds.js'

const resourceDisabledLayerSources = `dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_DISABLED_LAYER_SOURCES}`

const selectDisabledLayerSources = (state) => state.disabledLayerSources

const useDisabledLayerSources = () => {
    const { ids, changeIds } = useLayerSourceIds({
        resource: resourceDisabledLayerSources,
        select: selectDisabledLayerSources,
        set: setDisabledLayerSources,
        saveErrorMessage: i18n.t('Layer source changes could not be saved'),
        loadErrorMessage: i18n.t(
            'Layer sources could not be loaded. Reload the page to try again.'
        ),
    })

    const toggleDisabled = useCallback(
        (id) =>
            changeIds((ids) =>
                ids.includes(id)
                    ? ids.filter((disabledId) => disabledId !== id)
                    : [...ids, id]
            ),
        [changeIds]
    )

    return { disabledIds: ids ?? [], toggleDisabled }
}

export default useDisabledLayerSources
