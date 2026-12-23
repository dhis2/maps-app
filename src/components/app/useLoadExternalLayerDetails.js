import { useConfig, useDataEngine } from '@dhis2/app-runtime'
import log from 'loglevel'
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { setExternalLayerDetails } from '../../actions/layerSources.js'
import { EXTERNAL_MAP_LAYER_DETAILS_QUERY } from '../../util/requests.js'
import { serverSupportsExternalMapLayerDetails } from '../../util/versionToggle.js'

// Not waited for: only the Add layer popover shows these details
export const useLoadExternalLayerDetails = () => {
    const { serverVersion } = useConfig()
    const engine = useDataEngine()
    const dispatch = useDispatch()

    useEffect(() => {
        // VERSION-TOGGLE: see util/versionToggle.js
        if (!serverSupportsExternalMapLayerDetails(serverVersion)) {
            return
        }

        let cancelled = false

        engine
            .query({ details: EXTERNAL_MAP_LAYER_DETAILS_QUERY })
            .then(({ details }) => {
                if (!cancelled) {
                    dispatch(
                        setExternalLayerDetails(
                            Object.fromEntries(
                                details.externalMapLayers.map(
                                    ({ id, ...layerDetails }) => [
                                        id,
                                        layerDetails,
                                    ]
                                )
                            )
                        )
                    )
                }
            })
            .catch((error) =>
                log.error('Failed to load external layer details', error)
            )

        return () => {
            cancelled = true
        }
    }, [serverVersion, engine, dispatch])
}
