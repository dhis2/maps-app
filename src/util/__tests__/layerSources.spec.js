import buildingsLayerSource from '../../constants/earthEngineLayers/buildings_GOOGLE.js' // Grouping: none
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import legacyPopulationTotalLayerSource from '../../constants/earthEngineLayers/legacy/population_total_Worldpop.js'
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
    resolveGroupKey,
    groupLayerSources,
    getLayerSourceGrouping,
    includeEarthEngineLayers,
    getLayerSourceId,
    getManagedLayerSourceId,
    getLayerSourceOrigin,
    getLayerSourceLabel,
    getLayerSourceDescription,
    getLayerSourceDescriptionWithComplement,
    matchesLayerSourceFilter,
    getLayerSourceDataTest,
    getLayerSourceFacts,
    getLayerSourceFactTables,
    getLayerSourceOriginLabel,
    getGroupedLayerNames,
    getLayerSourceLink,
    LAYER_SOURCE_ORIGIN_DHIS2,
    LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
    LAYER_SOURCE_ORIGIN_EXTERNAL,
} from '../layerSources.js'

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

describe('resolveGroupKey', () => {
    test('returns correct key depending on layer type and properties', () => {
        expect(resolveGroupKey(standardLayerSource)).toBe('standard')
        expect(resolveGroupKey(externalLayerSource)).toBe('suB1SFdc6RD')
        expect(resolveGroupKey(precipitationMonthlyERA5LayerSource())).toBe(
            'precipitation'
        )
        expect(resolveGroupKey(precipitationMonthlyCHIRPSLayerSource())).toBe(
            'precipitation'
        )
        expect(resolveGroupKey(vegetationMonthlyLayerSource())).toBe(
            'vegetation'
        )
        expect(resolveGroupKey(buildingsLayerSource())).toBe(
            'GOOGLE/Research/open-buildings/v3/polygons'
        )
    })
})

describe('groupLayerSources', () => {
    test('groups Earth Engine layers by groupId and keeps standalone layers separate', () => {
        const layers = [
            standardLayerSource,
            externalLayerSource,
            populationTotalLayerSource(),
            populationAgeSexLayerSource(),
            precipitationMonthlyERA5LayerSource(),
            precipitationWeeklyERA5LayerSource(),
            precipitationMonthlyCHIRPSLayerSource(),
            vegetationMonthlyLayerSource(),
            buildingsLayerSource(),
        ]

        const grouped = groupLayerSources(layers)

        // Should return an array
        expect(Array.isArray(grouped)).toBe(true)

        // Standalone standard layer should be preserved
        const standard = grouped.find((l) => l.layer === 'standard')
        expect(standard).toBeDefined()
        expect(standard.type).toBe('Standard')

        // External layer should be preserved
        const external = grouped.find((l) => l.config?.id === 'suB1SFdc6RD')
        expect(external).toBeDefined()
        expect(external.layer).toBe('external')

        // Population group should combine ERA5 and CHIRPS layers
        const populationGroup = grouped.find((l) => l.id === 'population')
        expect(populationGroup).toBeDefined()
        expect(Array.isArray(populationGroup.items)).toBe(true)
        expect(populationGroup.items.length).toBe(2)
        expect(populationGroup.items.map((i) => i.id)).toEqual(
            expect.arrayContaining([
                populationTotalLayerSource().layerId,
                populationAgeSexLayerSource().layerId,
            ])
        )

        // Precipitation group should combine ERA5 and CHIRPS layers
        const precipitationGroup = grouped.find((l) => l.id === 'precipitation')
        expect(precipitationGroup).toBeDefined()
        expect(Array.isArray(precipitationGroup.items)).toBe(true)
        expect(precipitationGroup.items.length).toBe(2)
        expect(precipitationGroup.items.map((i) => i.id)).toEqual(
            expect.arrayContaining([
                precipitationMonthlyERA5LayerSource().grouping.subGroup.id,
                precipitationWeeklyERA5LayerSource().grouping.subGroup.id,
            ])
        )
        // Precipitation ERA5 sub-group should combine monthly and weekly layers
        const era5SubGroup = precipitationGroup.items.find(
            (l) => l.id === 'precipitation_era5'
        )
        expect(era5SubGroup).toBeDefined()
        expect(Array.isArray(era5SubGroup.items)).toBe(true)
        expect(era5SubGroup.items.length).toBe(2)
        expect(era5SubGroup.items.map((i) => i.layerId)).toEqual(
            expect.arrayContaining([
                precipitationMonthlyERA5LayerSource().layerId,
                precipitationWeeklyERA5LayerSource().layerId,
            ])
        )

        // Vegetation group should exist and have 1 item
        const vegetationGroup = grouped.find((l) => l.id === 'vegetation')
        expect(vegetationGroup).toBeDefined()
        expect(vegetationGroup.items.length).toBe(1)
        expect(vegetationGroup.items[0].layerId).toBe(
            vegetationMonthlyLayerSource().layerId
        )

        // Buildings layer (no group) should be preserved
        const buildings = grouped.find(
            (l) => l.layerId === buildingsLayerSource().layerId
        )
        expect(buildings).toBeDefined()
        expect(buildings.layer).toBe('earthEngine')
    })

    test('does not add duplicate layers to group items', () => {
        const layers = [
            precipitationMonthlyERA5LayerSource(),
            precipitationMonthlyERA5LayerSource(), // duplicate
            precipitationMonthlyCHIRPSLayerSource(),
        ]

        const grouped = groupLayerSources(layers)
        const precipitationGroup = grouped.find((l) => l.id === 'precipitation')

        expect(precipitationGroup.items.length).toBe(2)
        expect(precipitationGroup.items.map((i) => i.id)).toEqual(
            expect.arrayContaining([
                precipitationMonthlyERA5LayerSource().grouping.subGroup.id,
                precipitationWeeklyERA5LayerSource().grouping.subGroup.id,
            ])
        )
    })
})

describe('getLayerSourceGrouping', () => {
    const expectGroupItemIds = (
        group,
        { groupId, expectedIds, key = 'id' }
    ) => {
        if (groupId !== undefined) {
            expect(group?.id).toBe(groupId)
        }
        expect(Array.isArray(group.items)).toBe(true)
        expect(group.items.length).toBe(expectedIds.length)
        const actualIds = group.items.map((i) => i[key])
        expect(actualIds).toEqual(expect.arrayContaining(expectedIds))
    }

    test('returns empty array if layer has no group', () => {
        const result = getLayerSourceGrouping(buildingsLayerSource().layerId)
        expect(result).toEqual({})
    })

    test('returns group with only the layer if no managed layers', () => {
        const populationGroup = getLayerSourceGrouping(
            populationTotalLayerSource().layerId
        )
        const populationGroupData = populationGroup.data.group
        expectGroupItemIds(populationGroupData, {
            groupId: 'population',
            expectedIds: [populationTotalLayerSource().layerId],
        })
        expect(populationGroup).not.toHaveProperty('period')

        const precipitationGroup = getLayerSourceGrouping(
            precipitationMonthlyERA5LayerSource().layerId
        )
        const precipitationGroupData = precipitationGroup.data.group // Group
        expectGroupItemIds(precipitationGroupData, {
            groupId: 'precipitation',
            expectedIds: ['precipitation_era5'],
        })
        expectGroupItemIds(precipitationGroupData.items[0], {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
        const precipitationGroupPeriod = precipitationGroup.period.group // Subgroup
        expectGroupItemIds(precipitationGroupPeriod, {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
    })

    test('includes managed layers from the same group', () => {
        const populationLayerIds = [populationAgeSexLayerSource().layerId]
        const populationGroup = getLayerSourceGrouping(
            populationTotalLayerSource().layerId,
            populationLayerIds
        )
        const populationGroupData = populationGroup.data.group
        expectGroupItemIds(populationGroupData, {
            groupId: 'population',
            expectedIds: [
                populationAgeSexLayerSource().layerId,
                populationTotalLayerSource().layerId,
            ],
        })
        expect(populationGroup).not.toHaveProperty('period')

        const precipitationLayerIds = [
            precipitationMonthlyERA5LayerSource().layerId,
            precipitationMonthlyCHIRPSLayerSource().layerId,
        ]
        const precipitationGroup = getLayerSourceGrouping(
            precipitationWeeklyERA5LayerSource().layerId,
            precipitationLayerIds
        )
        const precipitationGroupData = precipitationGroup.data.group // Group
        expectGroupItemIds(precipitationGroupData, {
            groupId: 'precipitation',
            expectedIds: ['precipitation_era5', 'precipitation_chirps'],
        })
        expectGroupItemIds(precipitationGroupData.items[0], {
            groupId: 'precipitation_era5',
            expectedIds: [
                precipitationWeeklyERA5LayerSource().layerId,
                precipitationMonthlyERA5LayerSource().layerId,
            ],
        })
        expectGroupItemIds(precipitationGroupData.items[1], {
            groupId: 'precipitation_chirps',
            expectedIds: [precipitationMonthlyCHIRPSLayerSource().layerId],
        })
        const precipitationGroupPeriod = precipitationGroup.period.group // Subgroup
        expectGroupItemIds(precipitationGroupPeriod, {
            groupId: 'precipitation_era5',
            expectedIds: [
                precipitationMonthlyERA5LayerSource().layerId,
                precipitationWeeklyERA5LayerSource().layerId,
            ],
        })
    })

    test('does not include layers from other groups', () => {
        const layerIds = [vegetationMonthlyLayerSource().layerId]
        const populationGroup = getLayerSourceGrouping(
            populationTotalLayerSource().layerId,
            layerIds
        )
        const populationGroupData = populationGroup.data.group
        expectGroupItemIds(populationGroupData, {
            groupId: 'population',
            expectedIds: [populationTotalLayerSource().layerId],
        })
        expect(populationGroup).not.toHaveProperty('period')

        const precipitationGroup = getLayerSourceGrouping(
            precipitationMonthlyERA5LayerSource().layerId,
            layerIds
        )
        const precipitationGroupData = precipitationGroup.data.group // Group
        expectGroupItemIds(precipitationGroupData, {
            groupId: 'precipitation',
            expectedIds: ['precipitation_era5'],
        })
        expectGroupItemIds(precipitationGroupData.items[0], {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
        const precipitationGroupPeriod = precipitationGroup.period.group // Subgroup
        expectGroupItemIds(precipitationGroupPeriod, {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
    })

    test('does not duplicate layers when a managed layer is the same as the main layer', () => {
        const populationLayerIds = [populationTotalLayerSource().layerId]
        const populationGroup = getLayerSourceGrouping(
            populationTotalLayerSource().layerId,
            populationLayerIds
        )
        const populationGroupData = populationGroup.data.group
        expectGroupItemIds(populationGroupData, {
            groupId: 'population',
            expectedIds: [populationTotalLayerSource().layerId],
        })
        expect(populationGroup).not.toHaveProperty('period')

        const precipitationLayerIds = [
            precipitationMonthlyERA5LayerSource().layerId,
        ]
        const precipitationGroup = getLayerSourceGrouping(
            precipitationMonthlyERA5LayerSource().layerId,
            precipitationLayerIds
        )
        const precipitationGroupData = precipitationGroup.data.group // Group
        expectGroupItemIds(precipitationGroupData, {
            groupId: 'precipitation',
            expectedIds: ['precipitation_era5'],
        })
        expectGroupItemIds(precipitationGroupData.items[0], {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
        const precipitationGroupPeriod = precipitationGroup.period.group // Subgroup
        expectGroupItemIds(precipitationGroupPeriod, {
            groupId: 'precipitation_era5',
            expectedIds: [precipitationMonthlyERA5LayerSource().layerId],
        })
    })
})

describe('includeEarthEngineLayers', () => {
    const defaultLayerSources = [...getDefaultLayerTypes(), externalLayerSource]

    test('inserts the managed Earth Engine layers between the DHIS2 layer types and the external layers', () => {
        const managedIds = [buildingsLayerSource().layerId]

        const layerSources = includeEarthEngineLayers(
            defaultLayerSources,
            managedIds
        )

        expect(layerSources.map(getManagedLayerSourceId)).toEqual([
            'thematic',
            'event',
            'trackedEntity',
            'facility',
            'orgUnit',
            buildingsLayerSource().layerId,
            'suB1SFdc6RD',
        ])
    })

    test('leaves out Earth Engine layers that are not managed, and legacy ones even when managed', () => {
        const layerSources = includeEarthEngineLayers(defaultLayerSources, [
            legacyPopulationTotalLayerSource().layerId,
        ])

        expect(layerSources).toEqual(defaultLayerSources)
    })

    test('does not change the default layer sources it is given', () => {
        const copy = [...defaultLayerSources]

        includeEarthEngineLayers(defaultLayerSources, [
            buildingsLayerSource().layerId,
        ])

        expect(defaultLayerSources).toEqual(copy)
    })
})

describe('layer source ids', () => {
    const precipitationGroup = groupLayerSources([
        precipitationMonthlyCHIRPSLayerSource(),
        precipitationMonthlyERA5LayerSource(),
    ])[0]
    const builtInBasemap = {
        id: 'osmLight',
        name: 'OSM Light',
        config: { type: 'tileLayer', url: 'https://example.org/{z}/{x}/{y}' },
    }

    test('getLayerSourceId gives one id per entry of the Add layer list, an Earth Engine group being one entry', () => {
        expect(getLayerSourceId(standardLayerSource)).toBe('standard')
        expect(getLayerSourceId(externalLayerSource)).toBe('suB1SFdc6RD')
        expect(getLayerSourceId(buildingsLayerSource())).toBe(
            buildingsLayerSource().layerId
        )
        expect(getLayerSourceId(precipitationGroup)).toBe('precipitation')
    })

    test('getManagedLayerSourceId gives one id per layer source, an Earth Engine layer in a group keeping its own', () => {
        expect(getManagedLayerSourceId(standardLayerSource)).toBe('standard')
        expect(getManagedLayerSourceId(externalLayerSource)).toBe('suB1SFdc6RD')
        expect(
            getManagedLayerSourceId(precipitationMonthlyERA5LayerSource())
        ).toBe(precipitationMonthlyERA5LayerSource().layerId)
        expect(getManagedLayerSourceId(builtInBasemap)).toBe('osmLight')
    })
})

describe('getLayerSourceOrigin', () => {
    test('sorts layer sources by where their data comes from: DHIS2, Earth Engine or external', () => {
        expect(getLayerSourceOrigin(standardLayerSource)).toBe(
            LAYER_SOURCE_ORIGIN_DHIS2
        )
        expect(getLayerSourceOrigin({ id: 'osmLight', config: {} })).toBe(
            LAYER_SOURCE_ORIGIN_DHIS2
        )
        expect(getLayerSourceOrigin(buildingsLayerSource())).toBe(
            LAYER_SOURCE_ORIGIN_EARTH_ENGINE
        )
        expect(
            getLayerSourceOrigin(
                groupLayerSources([precipitationMonthlyERA5LayerSource()])[0]
            )
        ).toBe(LAYER_SOURCE_ORIGIN_EARTH_ENGINE)
        expect(getLayerSourceOrigin(externalLayerSource)).toBe(
            LAYER_SOURCE_ORIGIN_EXTERNAL
        )
        expect(
            getLayerSourceOrigin({ layer: 'geoJsonUrl', name: 'Roads' })
        ).toBe(LAYER_SOURCE_ORIGIN_EXTERNAL)
    })
})

describe('getLayerSourceLabel', () => {
    test('uses the type of DHIS2 layer types and the name of other layer sources', () => {
        expect(getLayerSourceLabel(standardLayerSource)).toBe('Standard')
        expect(getLayerSourceLabel(externalLayerSource)).toBe('Labels overlay')
        expect(getLayerSourceLabel({})).toBe('')
    })
})

describe('getLayerSourceDescription', () => {
    test('leaves out the complement, which only the layer details show', () => {
        const chirps = precipitationMonthlyCHIRPSLayerSource()

        expect(getLayerSourceDescription(chirps)).toBe(chirps.description)
    })

    test('gives a group its own description when it has one', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
        ])[0]

        expect(getLayerSourceDescription(group)).toBe(
            precipitationMonthlyCHIRPSLayerSource().grouping.group.description
        )
    })

    test('gives a group without description the description of its first layer', () => {
        const group = groupLayerSources([vegetationMonthlyLayerSource()])[0]

        expect(getLayerSourceDescription(group)).toBe(
            vegetationMonthlyLayerSource().description
        )
    })

    test('is empty for a layer source without description', () => {
        expect(getLayerSourceDescription(externalLayerSource)).toBe('')
    })
})

describe('getLayerSourceDescriptionWithComplement', () => {
    test('joins the description and its complement', () => {
        const chirps = precipitationMonthlyCHIRPSLayerSource()

        expect(getLayerSourceDescriptionWithComplement(chirps)).toBe(
            `${chirps.description} ${chirps.descriptionComplement}`
        )
    })

    test('gives a group with a description of its own its own complement', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
        ])[0]
        const { description, descriptionComplement } =
            precipitationMonthlyCHIRPSLayerSource().grouping.group

        expect(getLayerSourceDescriptionWithComplement(group)).toBe(
            `${description} ${descriptionComplement}`
        )
    })

    test('gives a group without a description of its own the description and complement of its first layer', () => {
        const group = groupLayerSources([vegetationMonthlyLayerSource()])[0]
        const { description, descriptionComplement } =
            vegetationMonthlyLayerSource()

        expect(getLayerSourceDescriptionWithComplement(group)).toBe(
            `${description} ${descriptionComplement}`
        )
    })

    test('is empty for a layer source without description', () => {
        expect(
            getLayerSourceDescriptionWithComplement(externalLayerSource)
        ).toBe('')
    })
})

describe('matchesLayerSourceFilter', () => {
    const precipitationGroup = groupLayerSources([
        precipitationMonthlyCHIRPSLayerSource(),
        precipitationMonthlyERA5LayerSource(),
    ])[0]

    test('matches every layer source when the filter is empty', () => {
        expect(matchesLayerSourceFilter(externalLayerSource, '')).toBe(true)
        expect(matchesLayerSourceFilter(externalLayerSource, '  ')).toBe(true)
        expect(matchesLayerSourceFilter(externalLayerSource)).toBe(true)
    })

    test('matches the name and the description, ignoring case', () => {
        expect(matchesLayerSourceFilter(externalLayerSource, 'LABELS')).toBe(
            true
        )
        expect(
            matchesLayerSourceFilter(buildingsLayerSource(), 'outlines')
        ).toBe(true)
        expect(matchesLayerSourceFilter(externalLayerSource, 'rain')).toBe(
            false
        )
    })

    test('matches a group on the names and descriptions of the layers it holds', () => {
        expect(matchesLayerSourceFilter(precipitationGroup, 'ERA5')).toBe(true)
        expect(matchesLayerSourceFilter(precipitationGroup, 'snowfall')).toBe(
            true
        )
    })

    test('does not match words found only in the complement', () => {
        expect(
            matchesLayerSourceFilter(precipitationGroup, 'in-situ station')
        ).toBe(false)
    })

    test('matches the origin shown in the tag of each layer source', () => {
        expect(
            matchesLayerSourceFilter(precipitationGroup, 'earth engine')
        ).toBe(true)
        expect(matchesLayerSourceFilter(externalLayerSource, 'external')).toBe(
            true
        )
        expect(
            matchesLayerSourceFilter(externalLayerSource, 'earth engine')
        ).toBe(false)
    })

    test('matches every word of the search in any order, as the DHIS2 token search does', () => {
        expect(
            matchesLayerSourceFilter(precipitationGroup, ' era5  precipitation')
        ).toBe(true)
        expect(
            matchesLayerSourceFilter(
                buildingsLayerSource(),
                'satellite building'
            )
        ).toBe(true)
        expect(
            matchesLayerSourceFilter(
                precipitationGroup,
                'precipitation elevation'
            )
        ).toBe(false)
    })
})

describe('getLayerSourceDataTest', () => {
    test('lowercases the label and replaces white space with underscores', () => {
        expect(getLayerSourceDataTest('Precipitation monthly ERA5')).toBe(
            'addlayeritem-precipitation_monthly_era5'
        )
    })
})

describe('getLayerSourceFacts', () => {
    test('lists the facts of an Earth Engine layer that it has, with a link to its source', () => {
        const buildings = buildingsLayerSource()

        expect(getLayerSourceFacts(buildings)).toEqual([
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
            getLayerSourceFacts({ ...buildings, unit: undefined }).map(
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
            getLayerSourceFacts(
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
            getLayerSourceFacts(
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

        expect(getLayerSourceFacts(wms)).toEqual([
            { label: 'Service', value: 'WMS' },
            { label: 'Source', value: 'ows.globalfloods.eu', url: undefined },
        ])
    })

    test('tells TMS from XYZ tiles, which share a layer type', () => {
        const tms = {
            ...externalLayerSource,
            config: { type: 'tileLayer', tms: true },
        }

        expect(getLayerSourceFacts(tms)).toEqual([
            { label: 'Service', value: 'TMS' },
        ])
    })

    test('lists no facts for a group, whose layers differ, or for a layer type', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
        ])[0]

        expect(getLayerSourceFacts(group)).toEqual([])
        expect(getLayerSourceFacts(standardLayerSource)).toEqual([])
    })
})

describe('getLayerSourceFactTables', () => {
    const getTemporalResolution = ({ facts }) =>
        facts.find(({ label }) => label === 'Temporal resolution').value

    test('gives a single layer one table without a name, and a layer type none', () => {
        const buildings = buildingsLayerSource()

        expect(getLayerSourceFactTables(buildings)).toEqual([
            { facts: getLayerSourceFacts(buildings) },
        ])
        expect(getLayerSourceFactTables(standardLayerSource)).toEqual([])
    })

    test('gives a group without sub-groups one table that lists the periods of its layers in list order', () => {
        const group = groupLayerSources([
            vegetationMonthlyLayerSource(),
            vegetation16dayLayerSource(),
            vegetationWeeklyLayerSource(),
        ])[0]
        const tables = getLayerSourceFactTables(group)

        expect(tables).toHaveLength(1)
        expect(tables[0].name).toBeUndefined()
        expect(getTemporalResolution(tables[0])).toBe('Monthly, 16-day, weekly')
        expect(tables[0].facts).toContainEqual({
            label: 'Unit',
            value: 'unitless',
        })
    })

    test('names each period once when the layers of a dataset differ by their data, not by period', () => {
        const group = groupLayerSources([
            populationTotalLayerSource(),
            populationAgeSexLayerSource(),
        ])[0]

        expect(getTemporalResolution(getLayerSourceFactTables(group)[0])).toBe(
            'Yearly'
        )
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
            getLayerSourceFactTables(group).map((table) => [
                table.name,
                getTemporalResolution(table),
            ])
        ).toEqual([
            ['CHIRPS', 'Monthly (aggregated from Daily data)'],
            ['ERA5', 'Monthly, weekly'],
        ])
        expect(getLayerSourceFactTables(onlyERA5)).toEqual([
            {
                name: 'ERA5',
                facts: getLayerSourceFacts(
                    precipitationMonthlyERA5LayerSource()
                ),
            },
        ])
    })

    // ERA5-Land monthly and daily layers read two collections with their own catalog pages
    test('finds the same facts apart from the temporal resolution and the source link in every layer of a dataset, so one table describes them', () => {
        const firstFactsByDataset = new Map()

        for (const layer of getEarthEngineLayers()) {
            if (layer.grouping && !layer.legacy) {
                const { group, subGroup } = layer.grouping
                const datasetId = subGroup?.id ?? group.id
                const facts = getLayerSourceFacts(layer)
                    .filter(({ label }) => label !== 'Temporal resolution')
                    .map(({ label, value }) => ({ label, value }))
                if (!firstFactsByDataset.has(datasetId)) {
                    firstFactsByDataset.set(datasetId, facts)
                }
                expect(facts).toEqual(firstFactsByDataset.get(datasetId))
            }
        }
    })
})

describe('getLayerSourceOriginLabel', () => {
    test('names where an Earth Engine or external layer comes from', () => {
        expect(getLayerSourceOriginLabel(buildingsLayerSource())).toBe(
            'Earth Engine'
        )
        expect(getLayerSourceOriginLabel(externalLayerSource)).toBe('External')
    })
})

describe('getGroupedLayerNames', () => {
    test('lists the names of the layers in a group and its sub-groups', () => {
        const group = groupLayerSources([
            precipitationMonthlyCHIRPSLayerSource(),
            precipitationMonthlyERA5LayerSource(),
            precipitationWeeklyERA5LayerSource(),
        ])[0]

        expect(getGroupedLayerNames(group)).toEqual([
            'Precipitation monthly CHIRPS',
            'Precipitation monthly ERA5',
            'Precipitation weekly ERA5',
        ])
        expect(getGroupedLayerNames(buildingsLayerSource())).toEqual([])
    })
})

describe('getLayerSourceLink', () => {
    test('only gives web page links, since an admin types them', () => {
        expect(
            getLayerSourceLink({ descriptionUrl: 'https://example.org/flood' })
        ).toBe('https://example.org/flood')
        expect(
            getLayerSourceLink({ descriptionUrl: 'javascript:alert(1)' })
        ).toBeUndefined()
        expect(getLayerSourceLink(externalLayerSource)).toBeUndefined()
    })
})
