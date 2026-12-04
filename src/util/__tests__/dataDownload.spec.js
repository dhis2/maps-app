import FileSaver from 'file-saver'
import { createGeoJsonBlob, downloadData } from '../dataDownload.js'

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

describe('downloadData', () => {
    it('writes each period of a timeline layer as a number', async () => {
        const layer = {
            name: 'ANC',
            layer: 'thematic',
            data: [{ type: 'Feature', id: 'bo', properties: { id: 'bo' } }],
            valuesByPeriod: {
                202501: { bo: { value: '2,159', rawValue: 2159 } },
                202502: {},
            },
        }

        await downloadData({ layer })

        const [blob] = FileSaver.saveAs.mock.calls.at(-1)
        const [feature] = JSON.parse(blob.content[0]).features
        expect(feature.properties).toEqual({
            id: 'bo',
            period_202501: 2159,
            period_202502: null,
        })
    })
})
