import buildingsLayerSource from '../../constants/earthEngineLayers/buildings_GOOGLE.js' // Grouping: none
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import legacyPopulationTotalLayerSource from '../../constants/earthEngineLayers/legacy/population_total_Worldpop.js'
import populationAgeSexLayerSource from '../../constants/earthEngineLayers/population_age_sex_Worldpop-Global2.js' // Grouping: population
import populationTotalLayerSource from '../../constants/earthEngineLayers/population_total_Worldpop-Global2.js' // Grouping: population
import precipitationMonthlyCHIRPSLayerSource from '../../constants/earthEngineLayers/precipitation_monthly_CHIRPS.js' // Grouping: precipitation & precipitation_chirps
import precipitationMonthlyERA5LayerSource from '../../constants/earthEngineLayers/precipitation_monthly_ERA5-Land.js' // Grouping: precipitation & precipitation_era5
import precipitationWeeklyERA5LayerSource from '../../constants/earthEngineLayers/precipitation_weekly_ERA5-Land.js' // Grouping: precipitation & precipitation_era5
import vegetationMonthlyLayerSource from '../../constants/earthEngineLayers/vegetation_monthly_MOD13Q1.js' // Grouping: vegetation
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
    sortLayerSources,
    SORT_BY_NAME_ASC,
    SORT_BY_NAME_DESC,
    SORT_BY_TYPE,
    getLayerSourceDataTest,
    getLayerSourceOriginLabel,
    getOriginLabel,
    getStoredDisabledIds,
    excludeDisabledLayerSources,
    groupLayerSourcesByOrigin,
    filterLayerSourceSections,
    LAYER_SOURCE_FILTER_ALL,
    LAYER_SOURCE_STATUS_ENABLED,
    LAYER_SOURCE_STATUS_DISABLED,
    getGroupedLayerNames,
    getLayerSourceLink,
    getLayerSourceLinkLabel,
    DEFAULT_PINNED_LAYER_SOURCE_IDS,
    getStoredPinnedIds,
    splitPinnedLayerSources,
    togglePinnedId,
    movePinnedId,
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

    test('finds the same group in every layer of a group, so its row reads the same whichever layers are enabled', () => {
        const firstGroupById = new Map()

        for (const { grouping, legacy } of getEarthEngineLayers()) {
            if (grouping && !legacy) {
                const { group } = grouping
                if (!firstGroupById.has(group.id)) {
                    firstGroupById.set(group.id, group)
                }
                expect(group).toEqual(firstGroupById.get(group.id))
            }
        }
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

describe('turned off layer sources', () => {
    const defaultLayerSources = [...getDefaultLayerTypes(), externalLayerSource]

    test('getStoredDisabledIds keeps a stored list and turns anything else into an empty one', () => {
        expect(getStoredDisabledIds(['event'])).toEqual(['event'])
        expect(getStoredDisabledIds({})).toEqual([])
        expect(getStoredDisabledIds(undefined)).toEqual([])
    })

    test('excludeDisabledLayerSources leaves out layer types and external layers by their stored id', () => {
        const layerSources = excludeDisabledLayerSources(
            includeEarthEngineLayers(defaultLayerSources, [
                buildingsLayerSource().layerId,
            ]),
            ['event', 'suB1SFdc6RD']
        )

        expect(layerSources.map(getManagedLayerSourceId)).toEqual([
            'thematic',
            'trackedEntity',
            'facility',
            'orgUnit',
            buildingsLayerSource().layerId,
        ])
    })

    test('excludeDisabledLayerSources keeps everything until the list is loaded', () => {
        expect(excludeDisabledLayerSources(defaultLayerSources)).toEqual(
            defaultLayerSources
        )
    })

    test('groupLayerSourcesByOrigin gives the Manage dialog sections: layer types in tile order, the others by name, empty ones left out', () => {
        const otherExternal = {
            ...externalLayerSource,
            name: 'Admin boundaries',
            config: { ...externalLayerSource.config, id: 'abc123DEF45' },
        }
        const sections = groupLayerSourcesByOrigin(
            [...defaultLayerSources, otherExternal],
            [vegetationMonthlyLayerSource(), buildingsLayerSource()]
        )

        expect(
            sections.map(({ origin, layerSources }) => [
                origin,
                layerSources.map(getLayerSourceLabel),
            ])
        ).toEqual([
            [
                LAYER_SOURCE_ORIGIN_DHIS2,
                getDefaultLayerTypes().map(getLayerSourceLabel),
            ],
            [
                LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
                [
                    buildingsLayerSource().name,
                    vegetationMonthlyLayerSource().name,
                ],
            ],
            [
                LAYER_SOURCE_ORIGIN_EXTERNAL,
                ['Admin boundaries', 'Labels overlay'],
            ],
        ])
        expect(
            groupLayerSourcesByOrigin(getDefaultLayerTypes(), []).map(
                ({ origin }) => origin
            )
        ).toEqual([LAYER_SOURCE_ORIGIN_DHIS2])
    })
})

describe('filterLayerSourceSections', () => {
    const sections = groupLayerSourcesByOrigin(
        [...getDefaultLayerTypes(), externalLayerSource],
        [buildingsLayerSource(), vegetationMonthlyLayerSource()]
    )
    // Events and Building footprints turned off
    const isEnabled = (origin, layer) =>
        !['event', buildingsLayerSource().layerId].includes(
            getManagedLayerSourceId(layer)
        )
    const shown = (filters) =>
        filterLayerSourceSections(sections, {
            search: '',
            origin: LAYER_SOURCE_FILTER_ALL,
            status: LAYER_SOURCE_FILTER_ALL,
            isEnabled,
            ...filters,
        }).map(({ origin, layerSources }) => [
            origin,
            layerSources.map(getManagedLayerSourceId),
        ])

    test('shows every section and layer with nothing chosen', () => {
        expect(shown({})).toEqual(
            sections.map(({ origin, layerSources }) => [
                origin,
                layerSources.map(getManagedLayerSourceId),
            ])
        )
    })

    test('keeps the layers matching the search, leaving out emptied sections', () => {
        expect(shown({ search: 'labels' })).toEqual([
            [LAYER_SOURCE_ORIGIN_EXTERNAL, ['suB1SFdc6RD']],
        ])
    })

    test('keeps the section of the chosen type', () => {
        expect(shown({ origin: LAYER_SOURCE_ORIGIN_EARTH_ENGINE })).toEqual([
            [
                LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
                [
                    buildingsLayerSource().layerId,
                    vegetationMonthlyLayerSource().layerId,
                ],
            ],
        ])
    })

    test('keeps the enabled or the disabled layers', () => {
        expect(shown({ status: LAYER_SOURCE_STATUS_DISABLED })).toEqual([
            [LAYER_SOURCE_ORIGIN_DHIS2, ['event']],
            [
                LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
                [buildingsLayerSource().layerId],
            ],
        ])
        expect(
            shown({
                status: LAYER_SOURCE_STATUS_ENABLED,
                origin: LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
            })
        ).toEqual([
            [
                LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
                [vegetationMonthlyLayerSource().layerId],
            ],
        ])
    })

    test('shows nothing when no layer matches', () => {
        expect(
            shown({ search: 'labels', status: LAYER_SOURCE_STATUS_DISABLED })
        ).toEqual([])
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
        expect(matchesLayerSourceFilter(standardLayerSource, 'dhis2')).toBe(
            true
        )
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

describe('sortLayerSources', () => {
    const layers = [
        { type: 'Thematic' },
        { name: 'Precipitation weekly' },
        { name: 'elevation' },
        { name: 'Layer 10' },
        { name: 'Layer 2' },
    ]
    const labels = (sorted) => sorted.map(getLayerSourceLabel)

    test('keeps the catalogue order when sorting by type', () => {
        expect(sortLayerSources(layers, SORT_BY_TYPE)).toBe(layers)
        expect(sortLayerSources(layers)).toBe(layers)
    })

    test('sorts by name ignoring case, with numbers in numeric order', () => {
        expect(labels(sortLayerSources(layers, SORT_BY_NAME_ASC))).toEqual([
            'elevation',
            'Layer 2',
            'Layer 10',
            'Precipitation weekly',
            'Thematic',
        ])
        expect(labels(sortLayerSources(layers, SORT_BY_NAME_DESC))).toEqual([
            'Thematic',
            'Precipitation weekly',
            'Layer 10',
            'Layer 2',
            'elevation',
        ])
        expect(labels(layers)[0]).toBe('Thematic')
    })
})

describe('getLayerSourceDataTest', () => {
    test('lowercases the label and replaces white space with underscores', () => {
        expect(getLayerSourceDataTest('Precipitation monthly ERA5')).toBe(
            'addlayeritem-precipitation_monthly_era5'
        )
    })
})

describe('getLayerSourceOriginLabel', () => {
    test('names where a layer comes from', () => {
        expect(getLayerSourceOriginLabel(standardLayerSource)).toBe('DHIS2')
        expect(getLayerSourceOriginLabel(buildingsLayerSource())).toBe(
            'Earth Engine'
        )
        expect(getLayerSourceOriginLabel(externalLayerSource)).toBe('External')
    })

    test('getOriginLabel names an origin without a layer', () => {
        expect(getOriginLabel(LAYER_SOURCE_ORIGIN_EARTH_ENGINE)).toBe(
            'Earth Engine'
        )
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

    test('links each layer type to its section of the Maps user guide', () => {
        getDefaultLayerTypes().forEach((layerType) => {
            expect(getLayerSourceLink(layerType)).toMatch(
                /^https:\/\/docs\.dhis2\.org\/.+\/maps\.html#using_maps_\w+_layer$/
            )
            expect(getLayerSourceDescription(layerType)).not.toBe('')
        })
    })
})

describe('getLayerSourceLinkLabel', () => {
    test('names the user guide for layer types only', () => {
        getDefaultLayerTypes().forEach((layerType) => {
            expect(getLayerSourceLinkLabel(layerType)).toBe('Open user guide')
        })
        expect(getLayerSourceLinkLabel(externalLayerSource)).toBe(
            'More information'
        )
    })
})

describe('pinned layer sources', () => {
    const layerTypes = getDefaultLayerTypes()
    const populationGroup = groupLayerSources([
        populationTotalLayerSource(),
        populationAgeSexLayerSource(),
    ])[0]
    const layerSources = [
        ...layerTypes,
        populationGroup,
        buildingsLayerSource(),
        externalLayerSource,
    ]

    test('pins the layer types for users who never changed their pins', () => {
        expect(DEFAULT_PINNED_LAYER_SOURCE_IDS).toEqual(
            layerTypes.map(({ layer }) => layer)
        )
    })

    test('getStoredPinnedIds keeps pins of Earth Engine datasets renamed by an app update', () => {
        expect(
            getStoredPinnedIds([
                'thematic',
                legacyPopulationTotalLayerSource().layerId,
            ])
        ).toEqual(['thematic', populationTotalLayerSource().layerId])
        expect(getStoredPinnedIds({ broken: true })).toEqual(
            DEFAULT_PINNED_LAYER_SOURCE_IDS
        )
    })

    test('splitPinnedLayerSources gives the pinned in pin order and the others in catalogue order', () => {
        const { pinned, unpinned } = splitPinnedLayerSources(layerSources, [
            'suB1SFdc6RD',
            'thematic',
            'population',
        ])
        expect(pinned.map(getLayerSourceId)).toEqual([
            'suB1SFdc6RD',
            'thematic',
            'population',
        ])
        expect(unpinned.map(getLayerSourceId)).toEqual([
            'event',
            'trackedEntity',
            'facility',
            'orgUnit',
            buildingsLayerSource().layerId,
        ])
    })

    test('splitPinnedLayerSources leaves out pins of layer sources that are not available', () => {
        const { pinned, unpinned } = splitPinnedLayerSources(layerSources, [
            'deletedExternalLayer',
            'thematic',
        ])
        expect(pinned.map(getLayerSourceId)).toEqual(['thematic'])
        expect(unpinned).toHaveLength(layerSources.length - 1)
    })

    test('togglePinnedId adds a pin last and removes an existing one', () => {
        expect(togglePinnedId(['thematic'], 'population')).toEqual([
            'thematic',
            'population',
        ])
        expect(togglePinnedId(['thematic', 'population'], 'thematic')).toEqual([
            'population',
        ])
    })
})

describe('movePinnedId', () => {
    const ids = ['thematic', 'events', 'facility', 'population']

    test('puts a pin in the place of the pin it is dropped on, both ways', () => {
        expect(movePinnedId(ids, 'population', 'events')).toEqual([
            'thematic',
            'population',
            'events',
            'facility',
        ])
        expect(movePinnedId(ids, 'thematic', 'facility')).toEqual([
            'events',
            'facility',
            'thematic',
            'population',
        ])
    })

    test('keeps the pins as they are when either pin is unknown', () => {
        expect(movePinnedId(ids, 'elevation', 'events')).toBe(ids)
        expect(movePinnedId(ids, 'events', 'elevation')).toBe(ids)
    })
})
