import {
    GeoService,
    featureTiles,
    rasterSource,
    rasterStyle,
    stepLabel,
} from 'open-geo-service'
import { readFeatureStyle } from 'open-geo-service/maplibre'
import { OPEN_GEO_SERVICE_LAYER } from '../constants/layers.js'
import {
    MAPS_APP_NAMESPACE,
    MAPS_APP_KEY_OPEN_GEO_SERVICE,
} from '../constants/settings.js'

// An Open Geo Service instance, read through its JavaScript package (open-geo-service): the
// published STAC catalog and the files it names, as the GeoService map viewer reads them, so a
// dataset looks the same in both places.

export const OPEN_GEO_SERVICE_RESOURCE = `dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_OPEN_GEO_SERVICE}`

// Used until an administrator links another instance. Its datasets are still off by default.
export const DEFAULT_OPEN_GEO_SERVICE_URL = 'https://geoservice.dhis2.org/nepal'

// Trims whitespace and trailing slashes
export const normalizeUrl = (url = '') => {
    let normalized = url.trim()
    while (normalized.endsWith('/')) {
        normalized = normalized.slice(0, -1)
    }
    return normalized
}

// Returns { url, enabled } for the linked GeoService, or null if no instance is linked
export const fetchOpenGeoServiceSettings = async (engine) => {
    try {
        const { settings } = await engine.query({
            settings: { resource: OPEN_GEO_SERVICE_RESOURCE },
        })
        return settings?.url
            ? { ...settings, url: normalizeUrl(settings.url) }
            : null
    } catch {
        return null // Key is missing
    }
}

export const fetchOpenGeoServiceUrl = async (engine) =>
    (await fetchOpenGeoServiceSettings(engine))?.url ||
    DEFAULT_OPEN_GEO_SERVICE_URL

const services = {}

// One client per instance, so a raster's repository is opened once
export const getGeoService = (url) => {
    services[url] ??= new GeoService(url)
    return services[url]
}

// A raster collection has an Icechunk repository, read in the browser as the Open Geo Service map
// viewer reads it, so the instance only serves files
export const isRasterCollection = (collection) => {
    try {
        return Boolean(rasterSource(collection).repository)
    } catch {
        return false
    }
}

// A vector collection is drawn from its vector tiles, with its published style
export const isVectorCollection = (collection) =>
    Boolean(featureTiles(collection))

// One published dataset's STAC collection, by its id
export const fetchCollection = (url, datasetId) =>
    getGeoService(url).dataset(datasetId)

const collectionsCache = {}

// Published rasters and feature collections of an instance, as layer sources: all of them, or
// only the datasets named in `ids`, fetched once per url and ids. Tables are not layers of their
// own: a raster's values per org unit are read from them.
export const fetchCollections = (url, ids) => {
    const key = ids ? `${url} ${[...ids].sort().join(',')}` : url
    if (!collectionsCache[key]) {
        const service = getGeoService(url)
        collectionsCache[key] = service
            .datasets()
            .then((entries) =>
                Promise.allSettled(
                    entries
                        .filter(
                            ({ id, kind }) =>
                                (kind === 'raster' || kind === 'vector') &&
                                (!ids || ids.includes(id))
                        )
                        .map(async (entry) => ({
                            entry,
                            collection: await service.collection(entry.href),
                        }))
                )
            )
            .then((results) =>
                results
                    .filter(({ status }) => status === 'fulfilled')
                    .map(({ value }) => value)
                    .filter(
                        ({ collection }) =>
                            isRasterCollection(collection) ||
                            isVectorCollection(collection)
                    )
                    .map(getLayerSource)
            )
            .catch((error) => {
                delete collectionsCache[key]
                throw error
            })
    }
    return collectionsCache[key]
}

// A dataset as an entry in the add layer popover, by its dataset id (the catalog's, not the
// collection's own id, which names its kind)
export const getLayerSource = ({ entry, collection }) => ({
    layer: OPEN_GEO_SERVICE_LAYER,
    layerId: `${OPEN_GEO_SERVICE_LAYER}:${entry.id}`,
    name: entry.title || entry.id,
    img: collection.assets?.thumbnail?.href,
    description: collection.description,
    source: 'Open Geo Service',
    config: { datasetId: entry.id },
})

// The style GeoService publishes for a vector collection, over its PMTiles archive
export const fetchStyle = (url, collection) =>
    readFeatureStyle(getGeoService(url), collection)

const getBounds = (collection) => {
    const [x1, y1, x2, y2] = collection.extent?.spatial?.bbox?.[0] || []
    return x1 === undefined
        ? null
        : [
              [x1, y1],
              [x2, y2],
          ] // WGS84
}

// What the layer needs to draw a vector collection
export const getVectorOptions = (collection, style) => ({
    kind: 'vector',
    style,
    bounds: getBounds(collection),
    featureCount: collection['table:row_count'],
})

// The colour features are drawn with, for the legend
export const getVectorColor = (style) => {
    const layers = style?.layers || []
    const fill = layers.find((l) => l.type === 'fill')?.paint?.['fill-color']
    const circle = layers.find((l) => l.type === 'circle')?.paint?.[
        'circle-color'
    ]
    return typeof (fill || circle) === 'string' ? fill || circle : '#0066cc'
}

// The axes a reader steps through (time, month, ...), each step named as the package names it:
// `2026-03` for a month, `2026` for a year, a date for a day. A saved selection keeps these
// names, which stay valid as a dataset grows.
export const getDimensions = (collection) => {
    const cube = collection['cube:dimensions'] || {}
    return rasterStyle(collection)
        .dimensions.map((state) => ({
            key: state.key,
            isTemporal: cube[state.key]?.type === 'temporal',
            step: cube[state.key]?.step,
            steps: Array.from({ length: state.count }, (_, i) =>
                stepLabel(state, i)
            ),
        }))
        .filter((dim) => dim.steps.length > 0)
}

// Default to the latest time step and the first value of other dimensions
export const getDefaultSelection = (dimensions) =>
    Object.fromEntries(
        dimensions.map(({ key, isTemporal, steps }) => [
            key,
            isTemporal ? steps[steps.length - 1] : steps[0],
        ])
    )

// The step shown on each axis: the saved one while the dataset still has it, else the default,
// so the raster, its legend and its values per org unit show the same period
export const resolveSelection = (dimensions, selection = {}) => {
    const defaults = getDefaultSelection(dimensions)
    return Object.fromEntries(
        dimensions.map(({ key, steps }) => {
            const saved = steps.find(
                (value) => String(value) === String(selection[key])
            )
            return [key, saved ?? defaults[key]]
        })
    )
}

// Saved selections are values (stable as a dataset grows), the layer needs indexes
export const getSelectionIndexes = (dimensions, selection = {}) => {
    const defaults = getDefaultSelection(dimensions)
    return Object.fromEntries(
        dimensions.map(({ key, steps }) => {
            const index = steps.findIndex(
                (value) => String(value) === String(selection[key])
            )
            const fallback = steps.indexOf(defaults[key])
            return [key, index === -1 ? fallback : index]
        })
    )
}

const formatMonth = (month) =>
    new Date(Date.UTC(2000, month - 1)).toLocaleDateString(undefined, {
        month: 'long',
        timeZone: 'UTC',
    })

export const formatStep = (value, { key, isTemporal, step }) => {
    if (key === 'month' && /^\d{1,2}$/.test(String(value))) {
        return formatMonth(Number(value)) // Climate normals have a month dimension
    }
    if (!isTemporal) {
        return String(value)
    }
    const date = new Date(value)
    if (step === 'P1M') {
        return date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            timeZone: 'UTC',
        })
    }
    if (step === 'P1Y') {
        return String(date.getUTCFullYear())
    }
    return String(value)
}

export const getSelectionName = (dimensions, selection = {}) =>
    dimensions
        .map((dim) => formatStep(selection[dim.key], dim))
        .filter(Boolean)
        .join(', ')

// What the layer needs to draw a raster at the steps chosen, by index
export const getRenderOptions = (collection, dimensions, selection) => {
    const style = rasterStyle(collection)
    const indexes = getSelectionIndexes(dimensions, selection)
    return {
        kind: 'raster',
        collection,
        states: style.dimensions.map((state) => ({
            ...state,
            index: indexes[state.key] ?? state.index,
        })),
        unit: style.units,
        bounds: getBounds(collection),
    }
}
