import { createGeoJsonBlob, standardizeFilename } from '../dataDownload.js'

// Since we're not in a browser environment we unfortunately have to mock FileSaver and Blob
jest.mock('file-saver', () => ({ saveAs: jest.fn() }))

jest.mock('../earthEngine.js', () => ({ hasClasses: jest.fn() }))

window.Blob = function (content, options) {
    return { content, options }
}

const sampleData = [
    {
        type: 'Feature',
        id: '1234',
        geometry: {
            type: 'MultiPolygon',
            coordinates: [
                [
                    [0, 0],
                    [1, 1],
                    [2, 3],
                    [0, 3],
                ],
            ],
        },
        attributes: {
            testAttribute: 'someValue',
            attr2: 'someOtherValue',
        },
    },
    {
        type: 'Feature',
        id: '1234',
        geometry: {
            type: 'Point',
            coordinates: [
                [
                    [0, 0],
                    [1, 1],
                    [2, 3],
                    [0, 3],
                ],
            ],
        },
        attributes: {
            testAttribute: 'someValue',
            attr2: 'someOtherValue',
        },
    },
]

const geoJSONString = JSON.stringify({
    type: 'FeatureCollection',
    features: sampleData,
})

describe('standardizeFilename', () => {
    it('keeps letters, digits and single spaces', () => {
        expect(standardizeFilename('Map 2024', 'png')).toBe('Map 2024.png')
    })

    it('removes characters not allowed in file names', () => {
        expect(standardizeFilename('a\\b/c:d*e?f"g<h>i|j', 'png')).toBe(
            'abcdefghij.png'
        )
    })

    it('removes control characters', () => {
        expect(standardizeFilename('Map\u0000\n2024', 'png')).toBe(
            'Map2024.png'
        )
    })

    it('keeps hyphens, underscores, dots and parentheses', () => {
        expect(standardizeFilename('ANC - Q1_2024 (v1.2)', 'png')).toBe(
            'ANC - Q1_2024 (v1.2).png'
        )
    })

    it('collapses repeated spaces', () => {
        expect(standardizeFilename('Map   of  Bo', 'geojson')).toBe(
            'Map of Bo.geojson'
        )
    })

    it.each([
        ['accented Latin', 'Région', 'Région.png'],
        ['combining accent', 'Région', 'Région.png'],
        ['Cyrillic', 'Карта Сьерра-Леоне', 'Карта Сьерра-Леоне.png'],
        ['Arabic', 'خريطة سيراليون', 'خريطة سيراليون.png'],
        ['Lao', 'ແຜນທີ່ ລາວ', 'ແຜນທີ່ ລາວ.png'],
    ])('keeps %s characters', (_, name, expected) => {
        expect(standardizeFilename(name, 'png')).toBe(expected)
    })
})

describe('createGeoJsonBlob and downloadGeoJson', () => {
    let blob
    it('should generate a geoJSON string and set content-type correctly', () => {
        blob = createGeoJsonBlob(sampleData)
        expect(blob).toMatchObject({
            content: [geoJSONString],
            options: {
                type: 'application/json;charset=utf-8',
            },
        })
    })
})
