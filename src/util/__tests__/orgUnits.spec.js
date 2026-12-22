import {
    USER_ORG_UNIT,
    USER_ORG_UNIT_CHILDREN,
    USER_ORG_UNIT_GRANDCHILDREN,
} from '@dhis2/analytics'
import {
    getStyledOrgUnits,
    addGroupCountsToLegend,
    addLevelCountsToLegend,
    getOrgUnitsWithoutCoordsCount,
    fetchAndParseGroupSet,
    loadGroupSetData,
    getUserOrgUnitIdsByKeyword,
    fetchOrgUnitPaths,
    fetchOrgUnitPathDetails,
    attachOrgUnitPaths,
    buildKnownOrgUnitNames,
} from '../orgUnits.js'

describe('getUserOrgUnitIdsByKeyword', () => {
    it('returns empty arrays for all three keywords when no org units are given', () => {
        expect(getUserOrgUnitIdsByKeyword()).toEqual({
            [USER_ORG_UNIT]: [],
            [USER_ORG_UNIT_CHILDREN]: [],
            [USER_ORG_UNIT_GRANDCHILDREN]: [],
        })
    })

    it('resolves USER_ORGUNIT to the ids of the user’s own org units', () => {
        const result = getUserOrgUnitIdsByKeyword([{ id: 'a' }, { id: 'b' }])
        expect(result[USER_ORG_UNIT]).toEqual(['a', 'b'])
    })

    it('resolves USER_ORGUNIT_CHILDREN to the flattened children of every user org unit', () => {
        const result = getUserOrgUnitIdsByKeyword([
            { id: 'a', children: [{ id: 'a1' }, { id: 'a2' }] },
            { id: 'b', children: [{ id: 'b1' }] },
        ])
        expect(result[USER_ORG_UNIT_CHILDREN]).toEqual(['a1', 'a2', 'b1'])
    })

    it('resolves USER_ORGUNIT_GRANDCHILDREN to the flattened grandchildren of every user org unit', () => {
        const result = getUserOrgUnitIdsByKeyword([
            {
                id: 'a',
                children: [
                    { id: 'a1', children: [{ id: 'a1a' }, { id: 'a1b' }] },
                    { id: 'a2', children: [{ id: 'a2a' }] },
                ],
            },
        ])
        expect(result[USER_ORG_UNIT_GRANDCHILDREN]).toEqual([
            'a1a',
            'a1b',
            'a2a',
        ])
    })

    it('treats a missing children field as having no children or grandchildren', () => {
        const result = getUserOrgUnitIdsByKeyword([{ id: 'a' }])
        expect(result[USER_ORG_UNIT_CHILDREN]).toEqual([])
        expect(result[USER_ORG_UNIT_GRANDCHILDREN]).toEqual([])
    })
})

describe('fetchOrgUnitPaths error handling', () => {
    it('fetchOrgUnitPaths returns an empty array when the query fails', async () => {
        const engine = {
            query: jest.fn().mockRejectedValue(new Error('Network error')),
        }
        const result = await fetchOrgUnitPaths(engine, ['ou1'])
        expect(result).toEqual([])
    })

    it('fetchOrgUnitPaths keeps results from batches that succeed when another batch fails', async () => {
        const batch1Ids = Array.from({ length: 100 }, (_, i) => `ou${i}`)
        const batch2Ids = ['ouExtra']
        const engine = {
            query: jest.fn((query, { variables }) => {
                if (variables.ids === batch1Ids.join(',')) {
                    return Promise.resolve({
                        organisationUnits: {
                            organisationUnits: [
                                { id: 'ou0', path: '/root/ou0' },
                            ],
                        },
                    })
                }
                return Promise.reject(new Error('Network error'))
            }),
        }
        const result = await fetchOrgUnitPaths(engine, [
            ...batch1Ids,
            ...batch2Ids,
        ])
        expect(result).toEqual([{ id: 'ou0', path: '/root/ou0' }])
    })

    it('fetchOrgUnitPaths skips a batch whose response is missing the organisationUnits array', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({ organisationUnits: {} }),
        }
        const result = await fetchOrgUnitPaths(engine, ['ou1'])
        expect(result).toEqual([])
    })

    it('fetchOrgUnitPathDetails returns an empty object when the query fails', async () => {
        const engine = {
            query: jest.fn().mockRejectedValue(new Error('Network error')),
        }
        const result = await fetchOrgUnitPathDetails(engine, ['ou1'])
        expect(result).toEqual({})
    })

    it('fetchOrgUnitPathDetails resolves ids to their name and level', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                orgUnits: {
                    organisationUnits: [
                        { id: 'ou1', name: 'Sierra Leone', level: 1 },
                        { id: 'ou2', name: 'Bo', level: 2 },
                    ],
                },
            }),
        }
        const result = await fetchOrgUnitPathDetails(engine, ['ou1', 'ou2'])
        expect(result).toEqual({
            ou1: { name: 'Sierra Leone', level: 1 },
            ou2: { name: 'Bo', level: 2 },
        })
    })

    it('fetchOrgUnitPathDetails threads nameProperty through to the query fields', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({ orgUnits: {} }),
        }
        await fetchOrgUnitPathDetails(engine, ['ou1'], 'displayShortName')
        const [, { variables }] = engine.query.mock.calls[0]
        expect(variables.nameProperty).toBe('displayShortName')
    })
})

describe('attachOrgUnitPaths', () => {
    const getOuId = (feature) => feature.properties.ouId

    it("attaches each feature's org unit path via one bulk lookup over the distinct set of ids", async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                organisationUnits: {
                    organisationUnits: [
                        { id: 'ou1', path: '/country1/ou1' },
                        { id: 'ou2', path: '/country1/ou2' },
                    ],
                },
            }),
        }
        const features = [
            { properties: { ouId: 'ou1' } },
            { properties: { ouId: 'ou2' } },
            { properties: { ouId: 'ou1' } },
        ]

        const result = await attachOrgUnitPaths(features, engine, getOuId)

        expect(result.map((f) => f.properties.orgUnitPath)).toEqual([
            '/country1/ou1',
            '/country1/ou2',
            '/country1/ou1',
        ])
        const [, { variables }] = engine.query.mock.calls[0]
        expect(variables.ids).toBe('ou1,ou2')
    })

    it('falls back to null when a path could not be resolved', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                organisationUnits: { organisationUnits: [] },
            }),
        }
        const result = await attachOrgUnitPaths(
            [{ properties: { ouId: 'ou1' } }],
            engine,
            getOuId
        )
        expect(result[0].properties.orgUnitPath).toBeNull()
        expect(result[0].properties.orgUnitOwn).toBe('ou1')
    })

    it('gives the Org unit column the org unit’s own id, not its path', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                organisationUnits: {
                    organisationUnits: [{ id: 'ou1', path: '/country1/ou1' }],
                },
            }),
        }
        const result = await attachOrgUnitPaths(
            [{ properties: { ouId: 'ou1' } }],
            engine,
            getOuId
        )
        expect(result[0].properties.orgUnitOwn).toBe('ou1')
    })

    it('is a no-op that returns the input untouched when there are no features', async () => {
        const engine = { query: jest.fn() }
        const features = []
        const result = await attachOrgUnitPaths(features, engine, getOuId)
        expect(result).toBe(features)
        expect(engine.query).not.toHaveBeenCalled()
    })
})

describe('buildKnownOrgUnitNames', () => {
    it("seeds a row's own id/name pair", () => {
        const rows = [{ id: 'ou1', name: 'Facility 1' }]
        expect(buildKnownOrgUnitNames(rows)).toEqual(
            new Map([['ou1', 'Facility 1']])
        )
    })

    it("seeds a row's parentId/parentName pair alongside its own", () => {
        const rows = [
            {
                id: 'ou1',
                name: 'Facility 1',
                parentId: 'region1',
                parentName: 'Region 1',
            },
        ]
        expect(buildKnownOrgUnitNames(rows)).toEqual(
            new Map([
                ['ou1', 'Facility 1'],
                ['region1', 'Region 1'],
            ])
        )
    })

    it('ignores an incomplete id/name or parentId/parentName pair', () => {
        const rows = [
            { id: 'ou1', name: null },
            { id: null, name: 'Orphan name' },
            { id: 'ou2', name: 'Facility 2', parentId: 'region1' },
        ]
        expect(buildKnownOrgUnitNames(rows)).toEqual(
            new Map([['ou2', 'Facility 2']])
        )
    })

    it('dedupes the same id across multiple rows', () => {
        const rows = [
            {
                id: 'ou1',
                name: 'Facility 1',
                parentId: 'region1',
                parentName: 'Region 1',
            },
            { id: 'region1', name: 'Region 1' },
        ]
        expect(buildKnownOrgUnitNames(rows)).toEqual(
            new Map([
                ['ou1', 'Facility 1'],
                ['region1', 'Region 1'],
            ])
        )
    })

    it('contributes nothing for an event row (id is the event id, no name for the referenced org unit)', () => {
        const rows = [{ id: 'event1', orgUnit: 'ou1' }]
        expect(buildKnownOrgUnitNames(rows)).toEqual(new Map())
    })

    it('returns an empty map for no rows', () => {
        expect(buildKnownOrgUnitNames([])).toEqual(new Map())
        expect(buildKnownOrgUnitNames()).toEqual(new Map())
    })
})

describe('getStyledOrgUnits', () => {
    it('should return styled features and legend for facility layer', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: {
                    hasAdditionalGeometry: false,
                    dimensions: {},
                    iconUrl: 'http://iconurl.com',
                },
            },
        ]
        const groupSet = {
            id: '1',
            name: 'GroupSet1',
            organisationUnitGroups: [],
        }
        const config = { organisationUnitColor: 'red', radiusLow: 10 }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
        })

        expect(result.styledFeatures).toHaveLength(1)
        expect(result.styledFeatures[0]).toMatchObject({
            geometry: { type: 'Point' },
            properties: {
                hasAdditionalGeometry: false,
                dimensions: {},
                iconUrl: 'http://iconurl.com',
                radius: 10,
            },
        })
        expect(result.styledFeatures[0].properties.radius).toEqual(10)
        expect(result.legend.unit).toEqual('GroupSet1')
    })

    it('should return an empty facility item with count when no group set is selected', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: { dimensions: {} },
            },
        ]
        const result = getStyledOrgUnits({
            features,
            groupSet: {},
            config: {},
            baseUrl: '/baseUrl',
        })
        expect(result.legend.items).toHaveLength(1)
        expect(result.legend.items[0]).toMatchObject({ name: 'Facility' })
    })

    it('should return styled features and legend for orgUnit layer', () => {
        const features = [
            {
                geometry: { type: 'Polygon' },
                properties: { level: 1, dimensions: {} },
            },
        ]
        const groupSet = { name: 'GroupSet1', organisationUnitGroups: [] }

        const config = { organisationUnitColor: 'red', radiusLow: 10 }

        const orgUnitLevels = {
            1: 'Level1',
            2: 'Level2',
            3: 'Level3',
            4: 'Level4',
        }

        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/contextPath',
            orgUnitLevels,
        })

        expect(result.styledFeatures).toHaveLength(1)
        expect(result.styledFeatures[0]).toMatchObject({
            geometry: { type: 'Polygon' },
            properties: { level: 1, dimensions: {}, weight: 1 },
        })
        expect(result.legend).toMatchObject({
            unit: 'GroupSet1',
            items: [{ name: 'Level1' }],
        })
    })

    it('should filter out unclassified facility when unclassifiedLegend not set', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: {
                    hasAdditionalGeometry: false,
                    dimensions: {},
                },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                {
                    id: 'g1',
                    name: 'Group1',
                    color: '#ff0000',
                    symbol: '21.png',
                },
            ],
        }
        const config = { radiusLow: 10 }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
        })

        expect(result.styledFeatures).toHaveLength(0)
        expect(result.legend.items).not.toContainEqual(
            expect.objectContaining({ name: 'Unclassified' })
        )
    })

    it('should include unclassified facility with unclassifiedLegend color when set', () => {
        const unclassifiedColor = '#aabbcc'
        const features = [
            {
                geometry: { type: 'Point' },
                properties: {
                    hasAdditionalGeometry: false,
                    dimensions: {},
                },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                {
                    id: 'g1',
                    name: 'Group1',
                    color: '#ff0000',
                    symbol: '21.png',
                },
            ],
        }
        const config = {
            radiusLow: 10,
            unclassifiedLegend: { color: unclassifiedColor },
        }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
        })

        expect(result.styledFeatures).toHaveLength(1)
        expect(result.styledFeatures[0].properties.color).toBe(
            unclassifiedColor
        )
        expect(result.styledFeatures[0].properties.iconUrl).toBeUndefined()
        expect(result.legend.items).toContainEqual(
            expect.objectContaining({
                name: 'Unclassified',
                color: unclassifiedColor,
            })
        )
    })

    it('names each feature’s legend class as the layer card does: its group, or the unclassified name', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: { dimensions: { gs1: 'g1' } },
            },
            {
                geometry: { type: 'Point' },
                properties: { dimensions: {} },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'Facility Type',
            organisationUnitGroups: [
                { id: 'g1', name: 'CHC', color: '#ff0000', symbol: '21.png' },
            ],
        }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config: {
                radiusLow: 10,
                unclassifiedLegend: { color: '#cccccc', name: 'Unknown' },
            },
            baseUrl: '/baseUrl',
        })

        expect(
            result.styledFeatures.map(({ properties }) => [
                properties.legend,
                properties.group,
                properties.icon,
            ])
        ).toEqual([
            ['CHC', 'CHC', '/baseUrl/images/orgunitgroup/21.png'],
            ['Unknown', undefined, 'unclassified'],
        ])
    })

    it('should use custom name from unclassifiedLegend when provided', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: { hasAdditionalGeometry: false, dimensions: {} },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                {
                    id: 'g1',
                    name: 'Group1',
                    color: '#ff0000',
                    symbol: '21.png',
                },
            ],
        }
        const config = {
            radiusLow: 10,
            unclassifiedLegend: { color: '#cccccc', name: 'Unknown' },
        }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
        })

        expect(result.legend.items).toContainEqual(
            expect.objectContaining({ name: 'Unknown' })
        )
    })

    it('should always add Unclassified legend item when unclassifiedLegend is set, even if all features are matched', () => {
        const features = [
            {
                geometry: { type: 'Point' },
                properties: {
                    hasAdditionalGeometry: false,
                    dimensions: { gs1: 'g1' },
                },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                {
                    id: 'g1',
                    name: 'Group1',
                    color: '#ff0000',
                    symbol: '21.png',
                },
            ],
        }
        const config = {
            radiusLow: 10,
            unclassifiedLegend: { color: '#cccccc' },
        }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
        })

        expect(result.legend.items).toContainEqual(
            expect.objectContaining({ name: 'Unclassified', color: '#cccccc' })
        )
        // Marked so the data table sorts it as the lowest class
        expect(
            result.legend.items.find((item) => item.name === 'Unclassified')
                .isUnclassified
        ).toBe(true)
        expect(result.styledFeatures[0].properties.group).toBe('Group1')
    })

    it('should include unclassified orgunit with unclassifiedLegend color when set', () => {
        const unclassifiedColor = '#aabbcc'
        const features = [
            {
                geometry: { type: 'Polygon' },
                properties: { level: 1, dimensions: {} },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                { id: 'g1', name: 'Group1', color: '#ff0000' },
            ],
        }
        const config = {
            organisationUnitColor: 'red',
            radiusLow: 10,
            unclassifiedLegend: { color: unclassifiedColor },
        }
        const orgUnitLevels = { 1: 'Level1' }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config,
            baseUrl: '/baseUrl',
            orgUnitLevels,
        })

        expect(result.styledFeatures).toHaveLength(1)
        expect(result.styledFeatures[0].properties.color).toBe(
            unclassifiedColor
        )
        expect(result.legend.items).toContainEqual(
            expect.objectContaining({
                name: 'Unclassified',
                color: unclassifiedColor,
            })
        )
    })

    it('colors org units by group, in the default color where they have another geometry, and gives none an icon', () => {
        const features = [
            {
                geometry: { type: 'Polygon' },
                properties: { level: 1, dimensions: { gs1: 'g1' } },
            },
            {
                geometry: { type: 'Point' },
                properties: {
                    level: 1,
                    dimensions: { gs1: 'g1' },
                    hasAdditionalGeometry: true,
                },
            },
            {
                geometry: { type: 'Polygon' },
                properties: { level: 1, dimensions: {} },
            },
        ]
        const groupSet = {
            id: 'gs1',
            name: 'GroupSet1',
            organisationUnitGroups: [
                { id: 'g1', name: 'Group1', color: '#ff0000' },
            ],
        }
        const result = getStyledOrgUnits({
            features,
            groupSet,
            config: { unclassifiedLegend: { color: '#aabbcc' } },
            baseUrl: '/baseUrl',
            orgUnitLevels: { 1: 'Level1' },
        })

        expect(
            result.styledFeatures.map(({ properties }) => [
                properties.color,
                properties.legend,
                properties.icon,
                properties.iconUrl,
            ])
        ).toEqual([
            ['#ff0000', 'Group1', undefined, undefined],
            ['#333333', 'Group1', undefined, undefined],
            ['#aabbcc', 'Unclassified', undefined, undefined],
        ])
    })
})

describe('addGroupCountsToLegend', () => {
    it('should initialize all item counts to 0', () => {
        const legendItems = [
            { id: 'g1', count: 5 },
            { id: 'g2', count: 3 },
        ]
        addGroupCountsToLegend(legendItems, [], { id: 'gs1' })
        expect(legendItems[0].count).toBe(0)
        expect(legendItems[1].count).toBe(0)
    })

    it('should increment count for features matching a group', () => {
        const legendItems = [
            { id: 'g1', count: 0 },
            { id: 'g2', count: 0 },
        ]
        const features = [
            { properties: { dimensions: { gs1: 'g1' } } },
            { properties: { dimensions: { gs1: 'g1' } } },
            { properties: { dimensions: { gs1: 'g2' } } },
        ]
        addGroupCountsToLegend(legendItems, features, { id: 'gs1' })
        expect(legendItems[0].count).toBe(2)
        expect(legendItems[1].count).toBe(1)
    })

    it('should not increment count for features with no matching group', () => {
        const legendItems = [{ id: 'g1', count: 0 }]
        const features = [{ properties: { dimensions: { gs1: 'g99' } } }]
        addGroupCountsToLegend(legendItems, features, { id: 'gs1' })
        expect(legendItems[0].count).toBe(0)
    })

    it('should handle features with missing dimensions gracefully', () => {
        const legendItems = [{ id: 'g1', count: 0 }]
        const features = [
            { properties: {} },
            { properties: { dimensions: {} } },
        ]
        addGroupCountsToLegend(legendItems, features, { id: 'gs1' })
        expect(legendItems[0].count).toBe(0)
    })
})

describe('getOrgUnitsWithoutCoordsCount', () => {
    it('should return zero count immediately when orgUnitIds is empty', async () => {
        const result = await getOrgUnitsWithoutCoordsCount({
            engine: {},
            orgUnitIds: [],
            userId: 'user1',
            features: [],
        })
        expect(result).toEqual({ count: 0, missingOrgUnits: [] })
    })

    it('should return error when no data element is found', async () => {
        const engine = {
            query: jest
                .fn()
                .mockResolvedValue({ dataElements: { dataElements: [] } }),
        }
        const result = await getOrgUnitsWithoutCoordsCount({
            engine,
            orgUnitIds: ['ou1'],
            userId: 'user1',
            features: [],
        })
        expect(result).toEqual({ error: true })
    })

    it('should count org units present in analytics but absent from features', async () => {
        const engine = {
            query: jest
                .fn()
                .mockResolvedValueOnce({
                    dataElements: { dataElements: [{ id: 'de1' }] },
                })
                .mockResolvedValueOnce({
                    orgUnitsCount: {
                        metaData: {
                            dimensions: { ou: ['ou1', 'ou2', 'ou3'] },
                            items: {
                                ou1: { name: 'OU 1' },
                                ou2: { name: 'OU 2' },
                                ou3: { name: 'OU 3' },
                            },
                        },
                    },
                }),
        }
        const result = await getOrgUnitsWithoutCoordsCount({
            engine,
            orgUnitIds: ['ou1', 'ou2', 'ou3'],
            userId: 'user1',
            features: [{ id: 'ou1' }],
        })
        expect(result.count).toBe(2)
        expect(result.missingOrgUnits).toHaveLength(2)
        expect(result.missingOrgUnits.map((o) => o.id)).toEqual(['ou2', 'ou3'])
    })

    it('should return error when engine query throws', async () => {
        const engine = {
            query: jest.fn().mockRejectedValue(new Error('Network error')),
        }
        const result = await getOrgUnitsWithoutCoordsCount({
            engine,
            orgUnitIds: ['ou1'],
            userId: 'user1',
            features: [],
        })
        expect(result).toEqual({ error: true })
    })
})

describe('fetchAndParseGroupSet', () => {
    it('should return parsed group set on success', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                groupSets: {
                    name: 'My Group Set',
                    organisationUnitGroups: [
                        {
                            id: 'g1',
                            name: 'Group 1',
                            color: '#ff0000',
                            symbol: '01.png',
                        },
                    ],
                },
            }),
        }
        const result = await fetchAndParseGroupSet(engine, { id: 'gs1' })
        expect(result).not.toBeNull()
        expect(result.name).toBe('My Group Set')
        expect(result.organisationUnitGroups).toHaveLength(1)
        expect(result.organisationUnitGroups[0].id).toBe('g1')
    })

    it('should return null when query fails', async () => {
        const engine = {
            query: jest.fn().mockRejectedValue(new Error('Not found')),
        }
        const result = await fetchAndParseGroupSet(engine, { id: 'gs1' })
        expect(result).toBeNull()
    })
})

describe('addLevelCountsToLegend', () => {
    const levels = [
        { level: 1, displayName: 'National' },
        { level: 2, displayName: 'District' },
    ]

    it('should initialize all item counts to 0', () => {
        const legendItems = [
            { name: 'National', count: 5 },
            { name: 'District', count: 3 },
        ]
        addLevelCountsToLegend(legendItems, [], levels)
        expect(legendItems[0].count).toBe(0)
        expect(legendItems[1].count).toBe(0)
    })

    it('should increment count for features matching a level', () => {
        const legendItems = [
            { name: 'National', count: 0 },
            { name: 'District', count: 0 },
        ]
        const features = [
            { properties: { level: 1 } },
            { properties: { level: 2 } },
            { properties: { level: 2 } },
        ]
        addLevelCountsToLegend(legendItems, features, levels)
        expect(legendItems[0].count).toBe(1)
        expect(legendItems[1].count).toBe(2)
    })

    it('should not increment count for features with no matching level', () => {
        const legendItems = [{ name: 'National', count: 0 }]
        const features = [{ properties: { level: 99 } }]
        addLevelCountsToLegend(legendItems, features, levels)
        expect(legendItems[0].count).toBe(0)
    })
})

describe('loadGroupSetData', () => {
    it('should return null when includeGroupSets is false', async () => {
        const engine = { query: jest.fn() }
        const result = await loadGroupSetData(engine, {}, false)
        expect(result).toBeNull()
        expect(engine.query).not.toHaveBeenCalled()
    })

    it('should return null when groupSet already has organisationUnitGroups', async () => {
        const engine = { query: jest.fn() }
        const groupSet = { id: 'gs1', organisationUnitGroups: [] }
        const result = await loadGroupSetData(engine, groupSet, true)
        expect(result).toBeNull()
        expect(engine.query).not.toHaveBeenCalled()
    })

    it('should mutate groupSet and return null on success', async () => {
        const engine = {
            query: jest.fn().mockResolvedValue({
                groupSets: {
                    name: 'My Group Set',
                    organisationUnitGroups: [
                        { id: 'g1', name: 'Group 1', color: '#ff0000' },
                    ],
                },
            }),
        }
        const groupSet = { id: 'gs1' }
        const result = await loadGroupSetData(engine, groupSet, true)
        expect(result).toBeNull()
        expect(groupSet.name).toBe('My Group Set')
        expect(groupSet.organisationUnitGroups).toHaveLength(1)
    })

    it('should return an error string when query fails', async () => {
        const engine = {
            query: jest.fn().mockRejectedValue(new Error('Not found')),
        }
        const groupSet = { id: 'gs1' }
        const result = await loadGroupSetData(engine, groupSet, true)
        expect(typeof result).toBe('string')
    })
})
