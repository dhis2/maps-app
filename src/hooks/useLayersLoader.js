import { Analytics, useDataOutputPeriodTypes } from '@dhis2/analytics'
import { useDataEngine, useConfig } from '@dhis2/app-runtime'
import { useAlert } from '@dhis2/app-service-alerts'
import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { clearDataFilter } from '../actions/dataFilters.js'
import { setLayerLoading, updateLayer } from '../actions/layers.js'
import { useCachedData } from '../components/cachedDataProvider/CachedDataProvider.jsx'
import useLoaderAlerts from '../components/loaders/useLoaderAlerts.js'
import { THEMATIC_LAYER, EVENT_LAYER } from '../constants/layers.js'
import earthEngineLoader from '../loaders/earthEngineLoader.js'
import eventLoader from '../loaders/eventLoader.js'
import externalLoader from '../loaders/externalLoader.js'
import facilityLoader from '../loaders/facilityLoader.js'
import geoJsonUrlLoader from '../loaders/geoJsonUrlLoader.js'
import orgUnitLoader from '../loaders/orgUnitLoader.js'
import thematicLoader from '../loaders/thematicLoader.js'
import trackedEntityLoader from '../loaders/trackedEntityLoader.js'
import {
    getActiveDataTableLayerId,
    hasActiveDataTableFilters,
    isDataTableOpen,
} from '../util/dataTable.js'
import {
    getFilterKeysOfChangedClasses,
    getFilterKeysWithoutColumn,
    getLegendClasses,
} from '../util/tableHeaders.js'

const loaders = {
    earthEngine: earthEngineLoader,
    event: eventLoader,
    external: externalLoader,
    facility: facilityLoader,
    orgUnit: orgUnitLoader,
    thematic: thematicLoader,
    geoJsonUrl: geoJsonUrlLoader,
    trackedEntity: trackedEntityLoader,
}

export const useLayersLoader = () => {
    const { baseUrl, serverVersion } = useConfig()
    const engine = useDataEngine()
    const [analyticsEngine] = useState(() => Analytics.getAnalytics(engine))
    const {
        systemSettings: {
            keyAnalysisDigitGroupSeparator,
            KeyTrackedEntityInstanceMaxLimit,
            KeyTrackedEntityMaxLimit,
        },
        currentUser,
        spatialSupport,
    } = useCachedData()
    const { showAlerts } = useLoaderAlerts()
    const allLayers = useSelector((state) => state.map.mapViews)
    const shownTableId = useSelector((state) =>
        isDataTableOpen(state.dataTable)
            ? getActiveDataTableLayerId(state.dataTable)
            : null
    )
    const dispatch = useDispatch()
    const { show: showLoaderAlert } = useAlert(
        ({ layer }) => `Could not load layer ${layer}`,
        { critical: true }
    )
    const periodTypeData = useDataOutputPeriodTypes()

    const {
        keyAnalysisDisplayProperty,
        id: userId,
        userOrgUnitIdsByKeyword,
    } = currentUser

    useEffect(() => {
        // The event table's extra columns: for the table on screen, and kept while table filters may use them
        const needsTableColumns = (layer) =>
            layer.id === shownTableId || hasActiveDataTableFilters(layer)

        async function loadLayer(config, loader) {
            // Read before loading, as loaders write the new legend into the config
            const previousClasses = getLegendClasses(config.legend)
            const result = await loader({
                config,
                engine,
                keyAnalysisDisplayProperty, // name/shortName
                keyAnalysisDigitGroupSeparator, // NONE/SPACE/COMMA
                userId,
                userOrgUnitIdsByKeyword, // Event loader
                baseUrl,
                analyticsEngine, // Thematic, Event and Tracked entity loader
                periodTypeData, // Thematic and Event loader
                serverVersion, // Tracked entity loader
                KeyTrackedEntityInstanceMaxLimit, // Tracked entity loader (2.40)
                KeyTrackedEntityMaxLimit, // Tracked entity loader
                loadExtended: needsTableColumns(config), // Event loader
                spatialSupport, // Event loader
            })
            if (result.alerts) {
                showAlerts(result.alerts)
            }
            dispatch(updateLayer(result))
            const filterKeysToClear = new Set([
                ...getFilterKeysWithoutColumn(result),
                ...getFilterKeysOfChangedClasses(previousClasses, result),
            ])
            filterKeysToClear.forEach((key) =>
                dispatch(clearDataFilter(result.id, key))
            )
        }

        const unloadedLayers = allLayers.filter((layer) => {
            if (layer.isLoading) {
                return false
            } else {
                // The layer is not loaded - load it
                if (!layer.isLoaded) {
                    return true
                }

                // The layer is loaded but the data table is now displayed and
                // event extended data hasn't been loaded yet - so load it
                if (
                    layer.layer === EVENT_LAYER &&
                    needsTableColumns(layer) &&
                    !layer.isExtended &&
                    (!layer.serverCluster || layer.forceClientCluster)
                ) {
                    return true
                }

                return false
            }
        })

        // only load layers that have not yet been loaded
        unloadedLayers.forEach((layerConfig) => {
            const loader = loaders[layerConfig.layer]
            if (!loader) {
                showLoaderAlert({ layer: layerConfig.layer })
                return
            }
            if (
                periodTypeData?.supportsEnabledPeriodTypes &&
                !periodTypeData?.enabledPeriodTypesData &&
                [THEMATIC_LAYER, EVENT_LAYER].includes(layerConfig.layer)
            ) {
                return
            }
            dispatch(setLayerLoading(layerConfig.id))
            loadLayer(layerConfig, loader)
        })
    }, [
        allLayers,
        dispatch,
        keyAnalysisDisplayProperty,
        keyAnalysisDigitGroupSeparator,
        userId,
        userOrgUnitIdsByKeyword,
        engine,
        analyticsEngine,
        periodTypeData,
        showAlerts,
        showLoaderAlert,
        baseUrl,
        shownTableId,
        serverVersion,
        spatialSupport,
        KeyTrackedEntityInstanceMaxLimit,
        KeyTrackedEntityMaxLimit,
    ])
}
