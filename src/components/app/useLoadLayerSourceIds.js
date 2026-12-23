import { useDataEngine } from '@dhis2/app-runtime'
import log from 'loglevel'
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'

// A list of layer source ids from the data store; a missing key gives the default ids
export const loadLayerSourceIds = async (
    engine,
    { resource, defaultIds, parse }
) => {
    try {
        const { ids } = await engine.query({ ids: { resource } })
        const parsedIds = parse(ids)
        return { ids: parsedIds, savedIds: parsedIds, stored: true }
    } catch (error) {
        if (error.details?.httpStatusCode === 404) {
            return { ids: defaultIds, savedIds: defaultIds, stored: false }
        }
        throw error
    }
}

// Loads a list of layer source ids at app start; see useLayerSourceIds for its state
export const useLoadLayerSourceIds = ({ load, set, fallbackIds }) => {
    const engine = useDataEngine()
    const dispatch = useDispatch()

    useEffect(() => {
        let cancelled = false

        load(engine)
            .then((layerSourceIds) => {
                if (!cancelled) {
                    dispatch(set(layerSourceIds))
                }
            })
            .catch((error) => {
                log.error('Failed to load layer source ids', error)
                // Changes are refused, so the stored ids are not overwritten
                if (!cancelled) {
                    dispatch(set({ ids: fallbackIds, loadFailed: true }))
                }
            })

        return () => {
            cancelled = true
        }
    }, [engine, dispatch, load, set, fallbackIds])
}
