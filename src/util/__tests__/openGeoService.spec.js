import {
    formatStep,
    getDefaultSelection,
    getDimensions,
    getRenderOptions,
    getSelectionIndexes,
    getVectorColor,
    getVectorOptions,
    isRasterCollection,
    isVectorCollection,
    normalizeUrl,
    resolveSelection,
} from '../openGeoService.js'

const collection = {
    id: 'era5land_temperature_monthly',
    extent: { spatial: { bbox: [[80.1, 26.4, 88.2, 30.4]] } },
    'proj:code': 'OGC:CRS84',
    'cube:dimensions': {
        t: {
            type: 'temporal',
            extent: ['2025-11-01T00:00:00Z', '2026-02-01T00:00:00Z'],
            step: 'P1M',
        },
        x: { type: 'spatial', axis: 'x', extent: [80.1, 88.2] },
        y: { type: 'spatial', axis: 'y', extent: [26.4, 30.4] },
    },
    'cube:variables': { t2m: { type: 'data', unit: 'degC' } },
    renders: { default: { rescale: [[-30, 30]] } },
    assets: {
        icechunk: {
            href: 'http://ocs/stac/rasters/era5land_temperature_monthly/data.icechunk/',
            type: 'application/vnd.zarr+icechunk',
        },
    },
}

const normal = {
    'cube:dimensions': {
        month: { type: 'other', values: [1, 2, 3], step: 1 },
    },
}

describe('openGeoService', () => {
    it('names the steps of a dimension as the package names them', () => {
        expect(getDimensions(collection)).toEqual([
            {
                key: 't',
                isTemporal: true,
                step: 'P1M',
                steps: ['2025-11', '2025-12', '2026-01', '2026-02'],
            },
        ])
        const [month] = getDimensions(normal)
        expect(month.steps).toEqual(['1', '2', '3'])
    })

    it('trims trailing slashes from a url', () => {
        expect(normalizeUrl(' http://ocs/api// ')).toBe('http://ocs/api')
    })

    it('defaults to the latest time step and resolves saved steps to indexes', () => {
        const dimensions = [
            ...getDimensions(collection),
            ...getDimensions(normal),
        ]
        expect(getDefaultSelection(dimensions)).toEqual({
            t: '2026-02',
            month: '1',
        })
        expect(
            getSelectionIndexes(dimensions, { t: '2025-12', month: 3 })
        ).toEqual({ t: 1, month: 2 })
        // A saved step that is gone falls back to the default
        expect(getSelectionIndexes(dimensions, { t: '1990-01' })).toEqual({
            t: 3,
            month: 0,
        })
        expect(
            resolveSelection(dimensions, { t: '1990-01', month: 3 })
        ).toEqual({ t: '2026-02', month: '3' })
    })

    it('formats steps by cadence', () => {
        const [time] = getDimensions(collection)
        expect(formatStep('2026-01', time)).toMatch(/2026/)
        expect(formatStep('2026', { ...time, step: 'P1Y' })).toBe('2026')
        const [month] = getDimensions(normal)
        expect(formatStep('3', month)).toBe(formatStep(3, month))
        expect(formatStep('3', month)).not.toBe('3')
        expect(formatStep('2026-01-05', { ...time, step: 'P1D' })).toBe(
            '2026-01-05'
        )
    })

    it('draws a raster at the steps chosen', () => {
        const dimensions = getDimensions(collection)
        const render = getRenderOptions(collection, dimensions, {
            t: '2025-12',
        })
        expect(render.kind).toBe('raster')
        expect(render.states.map(({ key, index }) => [key, index])).toEqual([
            ['t', 1],
        ])
        expect(render.unit).toBe('degC')
        expect(render.bounds).toEqual([
            [80.1, 26.4],
            [88.2, 30.4],
        ])
    })

    it('tells raster and vector collections apart by their assets', () => {
        const vector = {
            assets: {
                tiles: { href: 'http://ocs/stac/vectors/d/data.pmtiles' },
                style: {
                    href: 'http://ocs/stac/vectors/d/style.json',
                    roles: ['style'],
                },
            },
        }
        expect(isRasterCollection(collection)).toBe(true)
        expect(isVectorCollection(collection)).toBe(false)
        expect(isVectorCollection(vector)).toBe(true)
        expect(isRasterCollection(vector)).toBe(false)
        expect(isRasterCollection(undefined)).toBe(false)
    })

    it('draws a vector collection with its published style', () => {
        const style = {
            sources: { features: { type: 'vector' } },
            layers: [
                { type: 'line', paint: { 'line-color': '#1e3a5f' } },
                { type: 'fill', paint: { 'fill-color': '#0066cc' } },
            ],
        }
        const vector = { ...collection, 'table:row_count': 15 }

        expect(getVectorOptions(vector, style)).toEqual({
            kind: 'vector',
            style,
            bounds: [
                [80.1, 26.4],
                [88.2, 30.4],
            ],
            featureCount: 15,
        })
        expect(getVectorColor(style)).toBe('#0066cc')
        expect(getVectorColor({ layers: [] })).toBe('#0066cc')
    })
})
