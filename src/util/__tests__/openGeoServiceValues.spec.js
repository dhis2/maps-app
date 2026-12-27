import {
    addPointValues,
    getOrgUnitValues,
    getPeriodStart,
} from '../openGeoServiceValues.js'

// A table of values per org unit, described as GeoService publishes it
const rainfall = {
    'table:primary_datetime': 'period_start',
    'cube:dimensions': {
        feature_id: { type: 'geometry', bbox: [-13, 7, -10, 10] },
        period_start: { type: 'temporal', extent: [], step: 'P1M' },
        collection_id: { type: 'other', values: ['dhis2_org_units'] },
        // Listed before the reducer: the reducer column is found by its values
        member: { type: 'other', values: ['1', '2'] },
        reducer: { type: 'other', values: ['mean', 'max'] },
    },
    'cube:variables': {
        value: { type: 'data', unit: 'mm' },
        feature_name: { type: 'auxiliary', dimensions: ['feature_id'] },
    },
    links: [
        {
            rel: 'related',
            href: '../../vectors/dhis2_org_units/collection.json',
        },
    ],
}

const row = ([feature_id, period_start, reducer, value, member = 1]) => ({
    collection_id: 'dhis2_org_units',
    feature_id,
    period_start,
    member,
    reducer,
    value,
})

// The raster's axes as the layer reads them: the period, and an axis the table also has
const time = { key: 't', isTemporal: true }
const dimensions = [time, { key: 'member', isTemporal: false }]

describe('openGeoServiceValues', () => {
    it('names the first day of a step', () => {
        expect(getPeriodStart('2025')).toBe('2025-01-01')
        expect(getPeriodStart('2026-03')).toBe('2026-03-01')
        expect(getPeriodStart('2026-03-11')).toBe('2026-03-11')
    })

    it('keys the values of the slice shown by org unit and reducer', () => {
        const rows = [
            row(['A', '2026-02-01', 'mean', 4.5]),
            row(['A', '2026-02-01', 'max', 12]),
            row(['A', '2026-02-01', 'mean', 9, 2]),
            row(['A', '2026-01-01', 'mean', 1]),
            row(['B', '2026-02-01', 'mean', null]),
        ]
        expect(
            getOrgUnitValues({
                table: rainfall,
                rows,
                dimensions,
                selection: { t: '2026-02', member: 1 },
            })
        ).toEqual({
            values: { A: { mean: 4.5, max: 12 } },
            aggregationType: ['max', 'mean'],
        })
    })

    it('gives a class share as a percentage, by class code', () => {
        const landCover = {
            ...rainfall,
            'cube:dimensions': {
                ...rainfall['cube:dimensions'],
                period_start: { type: 'temporal', extent: [], step: 'P1Y' },
                class: { type: 'other', values: ['10', '50'] },
                reducer: { type: 'other', values: ['share'] },
            },
        }
        delete landCover['cube:dimensions'].member
        const rows = [
            { ...row(['A', '2025-01-01', 'share', 0.75]), class: '10' },
            { ...row(['A', '2025-01-01', 'share', 0.25]), class: '50' },
        ]
        expect(
            getOrgUnitValues({
                table: landCover,
                rows,
                dimensions: [time],
                selection: { t: '2025' },
                classes: [{ value: 10 }, { value: 50 }, { value: 60 }],
            })
        ).toEqual({
            values: { A: { 10: 75, 50: 25 } },
            aggregationType: 'percentage',
        })
    })

    it('samples the facilities the table does not hold from the raster', async () => {
        const service = { valuesAt: jest.fn().mockResolvedValue([7, null]) }
        const point = (id, coordinates) => ({
            id,
            geometry: { type: 'Point', coordinates },
        })
        const values = await addPointValues({
            service,
            collection: {},
            states: [],
            features: [
                point('A', [1, 1]),
                point('F1', [2, 2]),
                point('F2', [3, 3]),
                { id: 'D', geometry: { type: 'Polygon' } },
            ],
            values: { A: { mean: 1 } },
            aggregationType: ['mean', 'max'],
        })
        expect(service.valuesAt).toHaveBeenCalledWith(
            {},
            [
                [2, 2],
                [3, 3],
            ],
            []
        )
        expect(values).toEqual({ A: { mean: 1 }, F1: { mean: 7, max: 7 } })
    })
})
