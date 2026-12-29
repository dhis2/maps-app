import buildingsLayerSource from '../../constants/earthEngineLayers/buildings_GOOGLE.js' // Grouping: none
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import populationAgeSexLayerSource from '../../constants/earthEngineLayers/population_age_sex_Worldpop-Global2.js' // Grouping: population
import populationTotalLayerSource from '../../constants/earthEngineLayers/population_total_Worldpop-Global2.js' // Grouping: population
import precipitationMonthlyCHIRPSLayerSource from '../../constants/earthEngineLayers/precipitation_monthly_CHIRPS.js' // Grouping: precipitation & precipitation_chirps
import precipitationMonthlyERA5LayerSource from '../../constants/earthEngineLayers/precipitation_monthly_ERA5-Land.js' // Grouping: precipitation & precipitation_era5
import precipitationWeeklyERA5LayerSource from '../../constants/earthEngineLayers/precipitation_weekly_ERA5-Land.js' // Grouping: precipitation & precipitation_era5
import vegetation16dayLayerSource from '../../constants/earthEngineLayers/vegetation_16day_MOD13Q1.js' // Grouping: vegetation
import vegetationMonthlyLayerSource from '../../constants/earthEngineLayers/vegetation_monthly_MOD13Q1.js' // Grouping: vegetation
import vegetationWeeklyLayerSource from '../../constants/earthEngineLayers/vegetation_weekly_MOD13Q1.js' // Grouping: vegetation
import { getDefaultLayerTypes } from '../getDefaultLayerTypes.js'
import {
    getLayerSourceProperties,
    getLayerSourcePropertyLines,
    getLayerSourcePropertyTables,
} from '../layerSourceProperties.js'
import { groupLayerSources } from '../layerSources.js'

const standardLayerSource = {
    layer: 'standard', // thematic, event, trackedEntity, facility, orgUnit
    type: 'Standard',
    img: 'images/standard.png',
    opacity: 0.5,
}
const externalLayerSource = {
    layer: 'external',
    img: 'images/featurelayer.png',
    name: 'Labels overlay',
    opacity: 1,
    config: {
        id: 'suB1SFdc6RD',
        type: 'tileLayer',
        url: 'https://cartodb-basemaps-{s}.global.ssl.fastly.net/light_only_labels/{z}/{x}/{y}.png',
        attribution:
            '&copy; <a href=\\"http://www.openstreetmap.org/copyright\\">OpenStreetMap</a>, <a href=\\"https://carto.com/attributions\\">CARTO</a>',
        name: 'Labels overlay',
        tms: false,
        format: 'image/png',
    },
}

describe('getLayerSourceProperties', () => {
    test('lists the properties of an Earth Engine layer that it has, with a link to its source', () => {
        const buildings = buildingsLayerSource()

        expect(getLayerSourceProperties(buildings)).toEqual([
            { label: 'Unit', value: 'Number of buildings' },
            { label: 'Spatial resolution', value: '~0.5 meter' },
            { label: 'Temporal resolution', value: 'Single point in time' },
            { label: 'Temporal coverage', value: 'May 2023' },
            {
                label: 'Source',
                value: 'Google Research',
                url: buildings.sourceUrl,
            },
        ])
        expect(
            getLayerSourceProperties({ ...buildings, unit: undefined }).map(
                ({ label }) => label
            )
        ).not.toContain('Unit')
    })

    test('lists the service of an external layer and the text of its attribution, linked to its first web link', () => {
        const withAttribution = (attribution) => ({
            ...externalLayerSource,
            config: { ...externalLayerSource.config, attribution },
        })

        expect(
            getLayerSourceProperties(
                withAttribution(
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://carto.com/attributions">CARTO</a>'
                )
            )
        ).toEqual([
            { label: 'Service', value: 'XYZ' },
            {
                label: 'Source',
                value: '© OpenStreetMap, CARTO',
                url: 'https://www.openstreetmap.org/copyright',
            },
        ])
        expect(
            getLayerSourceProperties(
                withAttribution(
                    '<a href="javascript:alert(1)">Flood data</a><img src=x onerror=alert(1)>'
                )
            )[1]
        ).toEqual({ label: 'Source', value: 'Flood data', url: undefined })
    })

    test('gives the host of an external layer as its source when it has no attribution', () => {
        const wms = {
            ...externalLayerSource,
            config: {
                type: 'wmsLayer',
                url: 'https://ows.globalfloods.eu/glofas-ows/ows.py',
            },
        }

        expect(getLayerSourceProperties(wms)).toEqual([
            { label: 'Service', value: 'WMS' },
            { label: 'Source', value: 'ows.globalfloods.eu', url: undefined },
        ])
    })

    test('tells TMS from XYZ tiles, which share a layer type', () => {
        const tms = {
            ...externalLayerSource,
            config: { type: 'tileLayer', tms: true },
        }

        expect(getLayerSourceProperties(tms)).toEqual([
            { label: 'Service', value: 'TMS' },
        ])
    })

    test('lists what the tabs of a layer type dialog offer, then where its data comes from', () => {
        const getLabels = (layerType) =>
            getLayerSourceProperties(layerType).map(({ label }) => label)
        const [thematic, events, trackedEntities, facilities, orgUnits] =
            getDefaultLayerTypes()

        expect(getLayerSourceProperties(thematic)).toEqual([
            {
                label: 'Data',
                value: 'Indicators, data elements, data sets, event data items, program indicators, calculations',
            },
            {
                label: 'Period',
                value: 'Presets or start-end dates, shown as one map, a timeline or split maps',
            },
            { label: 'Filter', value: 'Categories, group sets' },
            { label: 'Style', value: 'Choropleth, bubble map, labels' },
            { label: 'Source', value: 'Analytics tables' },
        ])
        expect(getLabels(events)).toEqual(getLabels(thematic))
        expect(getLabels(trackedEntities)).toEqual([
            'Data',
            'Relationships',
            'Period',
            'Style',
            'Source',
        ])
        expect(getLabels(facilities)).toEqual(['Style', 'Source'])
        expect(getLabels(orgUnits)).toEqual(getLabels(facilities))
    })

    test('lists no properties for a group, whose layers differ', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
        ])[0]

        expect(getLayerSourceProperties(group)).toEqual([])
    })
})

describe('getLayerSourcePropertyTables', () => {
    const getTemporalResolution = ({ properties }) =>
        properties.find(({ label }) => label === 'Temporal resolution').value

    test('gives a single layer one table named after its dataset, and a layer without properties none', () => {
        const buildings = buildingsLayerSource()

        expect(getLayerSourcePropertyTables(buildings)).toEqual([
            {
                name: 'Open Buildings',
                properties: getLayerSourceProperties(buildings),
            },
        ])
        expect(getLayerSourcePropertyTables(standardLayerSource)).toEqual([])
    })

    test('gives a group without sub-groups one table that lists the periods of its layers in list order', () => {
        const group = groupLayerSources([
            vegetationMonthlyLayerSource(),
            vegetation16dayLayerSource(),
            vegetationWeeklyLayerSource(),
        ])[0]
        const tables = getLayerSourcePropertyTables(group)

        expect(tables).toHaveLength(1)
        expect(tables[0].name).toBe('MODIS')
        expect(getTemporalResolution(tables[0])).toBe('Monthly, 16-day, weekly')
        expect(tables[0].properties).toContainEqual({
            label: 'Unit',
            value: 'unitless',
        })
    })

    test('names each period once when the layers of a dataset differ by their data, not by period', () => {
        const group = groupLayerSources([
            populationTotalLayerSource(),
            populationAgeSexLayerSource(),
        ])[0]

        expect(
            getTemporalResolution(getLayerSourcePropertyTables(group)[0])
        ).toBe('Yearly')
    })

    test('gives each sub-group a table named after it, even when it is the only one enabled', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
            precipitationWeeklyERA5LayerSource(),
        ])[0]
        const onlyERA5 = groupLayerSources([
            precipitationMonthlyERA5LayerSource(),
        ])[0]

        expect(
            getLayerSourcePropertyTables(group).map((table) => [
                table.name,
                getTemporalResolution(table),
            ])
        ).toEqual([
            ['CHIRPS', 'Monthly (aggregated from Daily data)'],
            ['ERA5', 'Monthly, weekly'],
        ])
        expect(getLayerSourcePropertyTables(onlyERA5)).toEqual([
            {
                name: 'ERA5',
                properties: getLayerSourceProperties(
                    precipitationMonthlyERA5LayerSource()
                ),
            },
        ])
    })

    // ERA5-Land monthly and daily layers read two collections with their own catalog pages
    test('finds the same properties apart from the temporal resolution and the source link in every layer of a dataset, so one table describes them', () => {
        const firstPropertiesByDataset = new Map()

        for (const layer of getEarthEngineLayers()) {
            if (layer.grouping && !layer.legacy) {
                const { group, subGroup } = layer.grouping
                const datasetId = subGroup?.id ?? group.id
                const properties = getLayerSourceProperties(layer)
                    .filter(({ label }) => label !== 'Temporal resolution')
                    .map(({ label, value }) => ({ label, value }))
                if (!firstPropertiesByDataset.has(datasetId)) {
                    firstPropertiesByDataset.set(datasetId, properties)
                }
                expect(properties).toEqual(
                    firstPropertiesByDataset.get(datasetId)
                )
            }
        }
    })

    test('names every Earth Engine layer after its dataset, the same in every layer of a dataset, so its table and line have one name', () => {
        const firstNameByDataset = new Map()

        for (const layer of getEarthEngineLayers()) {
            if (!layer.legacy) {
                expect(layer.sourceDataset).toBeTruthy()
            }
            if (layer.grouping && !layer.legacy) {
                const { group, subGroup } = layer.grouping
                const datasetId = subGroup?.id ?? group.id
                if (!firstNameByDataset.has(datasetId)) {
                    firstNameByDataset.set(datasetId, layer.sourceDataset)
                }
                expect(layer.sourceDataset).toBe(
                    firstNameByDataset.get(datasetId)
                )
            }
        }
    })
})

describe('getLayerSourcePropertyLines', () => {
    test('gives an Earth Engine layer one line with its dataset, period, spatial resolution and temporal coverage', () => {
        const group = groupLayerSources([
            vegetationMonthlyLayerSource(),
            vegetation16dayLayerSource(),
            vegetationWeeklyLayerSource(),
        ])[0]

        expect(getLayerSourcePropertyLines(buildingsLayerSource())).toEqual([
            'Open Buildings · Single point in time · ~0.5 meter · May 2023',
        ])
        expect(getLayerSourcePropertyLines(group)).toEqual([
            'MODIS · Monthly, 16-day, weekly · ~250 meters · Since February 2000',
        ])
    })

    test('gives a group whose sub-groups differ one line per sub-group, named after its dataset', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
            precipitationWeeklyERA5LayerSource(),
        ])[0]

        expect(getLayerSourcePropertyLines(group)).toEqual([
            'CHIRPS · Monthly · ~5.5 kilometers · Since January 1981',
            'ERA5 · Monthly, weekly · ~9 kilometers · Since February 1950',
        ])
    })

    test('gives an external layer its service and source, and a layer type where its data comes from', () => {
        const [thematic, , , facilities] = getDefaultLayerTypes()
        const wms = {
            ...externalLayerSource,
            config: {
                type: 'wmsLayer',
                url: 'https://ows.globalfloods.eu/glofas-ows/ows.py',
            },
        }

        expect(getLayerSourcePropertyLines(wms)).toEqual([
            'WMS · ows.globalfloods.eu',
        ])
        expect(getLayerSourcePropertyLines(thematic)).toEqual([
            'Analytics tables',
        ])
        expect(getLayerSourcePropertyLines(facilities)).toEqual([
            'Organisation units',
        ])
        expect(getLayerSourcePropertyLines(standardLayerSource)).toEqual([])
    })
})
