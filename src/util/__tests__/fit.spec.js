import { poleOfInaccessibility } from '../../components/map/MapApi.js'
import { DURATION_DEFAULT, PADDING_DEFAULT } from '../../constants/layers.js'
import { fitFeatures, getFeaturesBounds, getPopupPosition } from '../fit.js'

jest.mock('../../components/map/MapApi.js', () => ({
    poleOfInaccessibility: jest.fn(() => [-11.5, 8.5]),
}))

const point = (coordinates) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates },
    properties: {},
})

describe('getFeaturesBounds', () => {
    test('returns the corners around all features', () => {
        expect(
            getFeaturesBounds([
                point([-12, 8]),
                point([-11, 9]),
                point([-10.5, 7.5]),
            ])
        ).toEqual([
            [-12, 7.5],
            [-10.5, 9],
        ])
    })

    test('ignores features without geometry', () => {
        expect(
            getFeaturesBounds([
                { type: 'Feature', geometry: null },
                point([-11, 8]),
            ])
        ).toEqual([
            [-11, 8],
            [-11, 8],
        ])
    })

    test.each([
        ['no features', []],
        ['no feature has a geometry', [{ type: 'Feature', geometry: null }]],
        [
            'geometries without coordinates',
            [
                {
                    type: 'Feature',
                    geometry: { type: 'MultiPolygon', coordinates: [] },
                },
            ],
        ],
    ])('returns null for %s', (_, features) => {
        expect(getFeaturesBounds(features)).toBe(null)
    })
})

describe('fitFeatures', () => {
    const createMap = ({ bearing = 0, zoom = 6 } = {}) => ({
        fitBounds: jest.fn(),
        getMapGL: () => ({ getBearing: () => bearing, getZoom: () => zoom }),
    })

    test('fits one feature, at most to zoom level 15 so its surroundings stay in view', () => {
        const map = createMap()
        fitFeatures(map, [point([-11, 8])])
        expect(map.fitBounds).toHaveBeenCalledWith(
            [
                [-11, 8],
                [-11, 8],
            ],
            {
                padding: PADDING_DEFAULT,
                duration: DURATION_DEFAULT,
                essential: true,
                maxZoom: 15,
                bearing: 0,
            }
        )
    })

    test('a map already closer than zoom level 15 keeps its zoom for a small feature', () => {
        const map = createMap({ zoom: 16.5 })
        fitFeatures(map, [point([-11, 8])])
        expect(map.fitBounds).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ maxZoom: 16.5 })
        )
    })

    test('keeps the rotation of a rotated map', () => {
        const map = createMap({ bearing: 30 })
        fitFeatures(map, [point([-11, 8])])
        expect(map.fitBounds).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ bearing: 30 })
        )
    })

    test('fits the box around several features', () => {
        const map = createMap()
        fitFeatures(map, [
            point([-12, 8]),
            point([-11, 9]),
            point([-10.5, 7.5]),
        ])
        expect(map.fitBounds).toHaveBeenCalledWith(
            [
                [-12, 7.5],
                [-10.5, 9],
            ],
            expect.objectContaining({ maxZoom: 15 })
        )
    })

    test('skips features without geometry', () => {
        const map = createMap()
        fitFeatures(map, [{ type: 'Feature', geometry: null }, point([-11, 8])])
        expect(map.fitBounds).toHaveBeenCalledWith(
            [
                [-11, 8],
                [-11, 8],
            ],
            expect.anything()
        )
    })

    test.each([
        ['there are no features', []],
        ['no feature has a geometry', [{ type: 'Feature', geometry: null }]],
        [
            'the features have no coordinates',
            [
                {
                    type: 'Feature',
                    geometry: { type: 'MultiPolygon', coordinates: [] },
                },
            ],
        ],
    ])('does not move the map when %s', (_, features) => {
        const map = createMap()
        fitFeatures(map, features)
        expect(map.fitBounds).not.toHaveBeenCalled()
    })
})

describe('getPopupPosition', () => {
    test.each([
        ['a point', { type: 'Point', coordinates: [-11, 8] }],
        [
            'a polygon',
            {
                type: 'Polygon',
                coordinates: [
                    [
                        [-12, 8],
                        [-11, 8],
                        [-11, 9],
                        [-12, 8],
                    ],
                ],
            },
        ],
        [
            'a multipolygon',
            {
                type: 'MultiPolygon',
                coordinates: [
                    [
                        [
                            [-12, 8],
                            [-11, 8],
                            [-11, 9],
                            [-12, 8],
                        ],
                    ],
                ],
            },
        ],
    ])('places the popup of %s where the map labels it', (_, geometry) => {
        expect(getPopupPosition(geometry)).toEqual([-11.5, 8.5])
        expect(poleOfInaccessibility).toHaveBeenLastCalledWith(geometry)
    })

    test.each([
        [
            'a line, which has no label position',
            {
                type: 'LineString',
                coordinates: [
                    [-12, 8],
                    [-11, 9],
                ],
            },
        ],
        [
            'a geometry without coordinates',
            { type: 'Polygon', coordinates: [] },
        ],
        ['no geometry', null],
    ])('has no position for %s', (_, geometry) => {
        expect(getPopupPosition(geometry)).toBe(null)
    })
})
