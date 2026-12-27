import { useDataEngine } from '@dhis2/app-runtime'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    DEFAULT_OPEN_GEO_SERVICE_URL,
    OPEN_GEO_SERVICE_RESOURCE,
    fetchOpenGeoServiceSettings,
    fetchCollections,
    normalizeUrl,
} from '../util/openGeoService.js'

// The stored settings, shared by all components (undefined until loaded)
let storedSettings

// Saves run one after the other, each from the settings the last one stored, so two quick
// changes do not overwrite each other
let pendingSave = Promise.resolve()

// The Open Geo Service linked to this DHIS2 instance, and its published
// raster and vector datasets as layer sources. An administrator chooses which datasets
// are available to add to maps. Until another instance is linked, the default instance
// is used; `settings` stays null until an administrator saves a choice.
// The instance is contacted only for the datasets made available, so a DHIS2 instance where
// none are sends it no request; `all` lists every dataset, for the administrator choosing them.
const useOpenGeoService = ({ all = false } = {}) => {
    const engine = useDataEngine()
    const [settings, setSettings] = useState(storedSettings)
    const [layerSources, setLayerSources] = useState([])
    const [error, setError] = useState()
    const isLoaded = settings !== undefined
    const url = isLoaded
        ? settings?.url || DEFAULT_OPEN_GEO_SERVICE_URL
        : undefined
    const isDefault = url === DEFAULT_OPEN_GEO_SERVICE_URL
    const enabled = useMemo(() => settings?.enabled || [], [settings])

    useEffect(() => {
        if (storedSettings === undefined) {
            fetchOpenGeoServiceSettings(engine)
                .then((settings) => {
                    storedSettings = settings
                    setSettings(settings)
                })
                .catch(setError)
        }
    }, [engine])

    useEffect(() => {
        if (!url || (!all && !enabled.length)) {
            setLayerSources([])
            return
        }
        let cancelled = false
        fetchCollections(url, all ? undefined : enabled)
            .then((layerSources) => {
                if (!cancelled) {
                    setLayerSources(layerSources)
                    setError(null)
                }
            })
            .catch((error) => !cancelled && setError(error))
        return () => {
            cancelled = true
        }
    }, [url, all, enabled])

    const save = useCallback(
        async (newSettings) => {
            await engine.mutate({
                resource: OPEN_GEO_SERVICE_RESOURCE,
                type: storedSettings ? 'update' : 'create',
                data: newSettings,
            })
            storedSettings = newSettings
            setSettings(newSettings)
        },
        [engine]
    )

    // Checks that the url is a GeoService instance before it is stored
    const link = useCallback(
        async (newUrl) => {
            const url = normalizeUrl(newUrl)
            await fetchCollections(url)
            await save({ url, enabled: [] })
        },
        [save]
    )

    // Goes back to the default instance
    const unlink = useCallback(async () => {
        await engine.mutate({
            resource: OPEN_GEO_SERVICE_RESOURCE,
            type: 'delete',
        })
        storedSettings = null
        setSettings(null)
    }, [engine])

    const setVisibility = useCallback(
        (datasetId, isVisible) => {
            const next = pendingSave
                .catch(() => {})
                .then(() => {
                    const current = (storedSettings?.enabled || []).filter(
                        (id) => id !== datasetId
                    )
                    return save({
                        url,
                        enabled: isVisible ? [...current, datasetId] : current,
                    })
                })
            pendingSave = next
            return next
        },
        [save, url]
    )

    return {
        url,
        isDefault,
        layerSources,
        enabled,
        error,
        link,
        unlink,
        setVisibility,
    }
}

export default useOpenGeoService
