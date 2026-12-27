import { fetchCollection, getGeoService } from '../../util/openGeoService.js'
import openGeoServiceLoader from '../openGeoServiceLoader.js'

jest.mock('../../components/map/MapApi.js', () => ({
    loadEarthEngineWorker: jest.fn(),
}))

jest.mock('../../util/openGeoService.js', () => ({
    ...jest.requireActual('../../util/openGeoService.js'),
    fetchCollection: jest.fn(),
    fetchStyle: jest.fn(),
    getGeoService: jest.fn(),
}))

const rainfall = {
    id: 'chirps3_precipitation_monthly',
    title: 'Precipitation monthly',
    'cube:dimensions': {
        t: {
            type: 'temporal',
            extent: ['2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z'],
            step: 'P1M',
        },
    },
    'cube:variables': { precip: { type: 'data', unit: 'mm' } },
    renders: { default: { rescale: [[0, 300]], nodata: -9999 } },
    assets: {
        icechunk: {
            href: 'http://ocs/stac/rasters/chirps/data.icechunk/',
            type: 'application/vnd.zarr+icechunk',
        },
    },
}

const table = {
    id: 'chirps3_precipitation_monthly_org_units',
    'table:primary_datetime': 'period_start',
    'cube:dimensions': {
        feature_id: { type: 'geometry', bbox: [-13, 7, -10, 10] },
        period_start: { type: 'temporal', extent: [], step: 'P1M' },
        collection_id: { type: 'other', values: ['dhis2_org_units'] },
        reducer: { type: 'other', values: ['mean'] },
    },
    'cube:variables': { value: { type: 'data', unit: 'mm' } },
    links: [
        {
            rel: 'related',
            href: '../../vectors/dhis2_org_units/collection.json',
        },
    ],
}

const district = {
    id: 'Bo',
    type: 'Polygon',
    co: '[[[-12,7],[-11,7],[-11,8],[-12,7]]]',
    na: 'Bo',
    le: 2,
}
const facility = {
    id: 'F1',
    type: 'Point',
    co: '[-11.5,7.5]',
    na: 'Clinic',
    le: 4,
}

// DHIS2: the linked instance, then the org units' geometries
const engine = (settings, geoFeatures = []) => ({
    query: jest.fn((query) =>
        Promise.resolve(query.settings ? { settings } : { geoFeatures })
    ),
})

const service = {
    tables: jest.fn().mockResolvedValue([table]),
    rows: jest.fn().mockResolvedValue([
        {
            feature_id: 'Bo',
            period_start: '2026-02-01',
            reducer: 'mean',
            value: 120,
        },
        {
            feature_id: 'Bo',
            period_start: '2026-01-01',
            reducer: 'mean',
            value: 80,
        },
    ]),
    valuesAt: jest.fn().mockResolvedValue([95]),
}

describe('openGeoServiceLoader', () => {
    beforeEach(() => {
        fetchCollection.mockResolvedValue(rainfall)
        getGeoService.mockReturnValue(service)
    })

    it('loads a saved raster at its saved step', async () => {
        const result = await openGeoServiceLoader({
            config: {
                id: 'layer1',
                layer: 'openGeoService',
                config: JSON.stringify({
                    datasetId: rainfall.id,
                    selection: { t: '2026-01' },
                }),
            },
            engine: engine({ url: 'http://ocs/' }),
        })

        expect(fetchCollection).toHaveBeenCalledWith('http://ocs', rainfall.id)
        expect(result.name).toBe('Precipitation monthly')
        expect(result.render.states[0].index).toBe(0)
        expect(result.render.url).toBe('http://ocs')
        expect(result.legend.unit).toBe('mm')
        expect(result.legend.items).toHaveLength(7)
        expect(result.data).toBeUndefined()
        expect(result.alerts).toEqual([])
    })

    it('uses the default instance when none is linked', async () => {
        await openGeoServiceLoader({
            config: { id: 'layer1', config: { datasetId: rainfall.id } },
            engine: { query: jest.fn().mockRejectedValue(new Error()) },
        })
        expect(fetchCollection).toHaveBeenCalledWith(
            'https://geoservice.dhis2.org/nepal',
            rainfall.id
        )
    })

    it('gives the org units their values in the period shown, as an Earth Engine layer', async () => {
        const result = await openGeoServiceLoader({
            config: {
                id: 'layer1',
                // A saved month the dataset no longer has: the latest is shown
                config: { datasetId: rainfall.id, selection: { t: '1990-01' } },
                rows: [
                    {
                        dimension: 'ou',
                        items: [{ id: 'Bo' }, { id: 'F1' }],
                    },
                ],
            },
            engine: engine({ url: 'http://ocs' }, [district, facility]),
        })

        expect(service.tables).toHaveBeenCalledWith(rainfall)
        expect(result.data.map((f) => f.id)).toEqual(['Bo', 'F1'])
        expect(result.render.states[0].index).toBe(1)
        expect(result.aggregationType).toEqual(['mean'])
        // The latest month from the table; the facility it does not hold, from the raster
        expect(result.orgUnitValues).toEqual({
            Bo: { mean: 120 },
            F1: { mean: 95 },
        })
        expect(service.valuesAt).toHaveBeenCalledWith(
            rainfall,
            [[-11.5, 7.5]],
            result.render.states
        )
    })

    it('warns when no values per org unit are published', async () => {
        service.tables.mockResolvedValueOnce([])
        const result = await openGeoServiceLoader({
            config: {
                id: 'layer1',
                config: { datasetId: rainfall.id },
                rows: [{ dimension: 'ou', items: [{ id: 'Bo' }] }],
            },
            engine: engine({ url: 'http://ocs' }, [district]),
        })
        expect(result.orgUnitValues).toBeUndefined()
        expect(result.alerts).toHaveLength(1)
        expect(result.alerts[0].warning).toBe(true)
    })
})
