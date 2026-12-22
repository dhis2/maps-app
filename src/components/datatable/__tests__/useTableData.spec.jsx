import { renderHook } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import useOptionSet from '../../../hooks/useOptionSet.js'
import useOrgUnitAncestorNames from '../../../hooks/useOrgUnitAncestorNames.js'
import { addLegendProperties } from '../../../util/styleByDataItem.js'
import { getColumnConfig } from '../../../util/tableColumns.js'
import { useTableData } from '../useTableData.js'

jest.mock('../../map/MapApi.js', () => ({
    loadEarthEngineWorker: jest.fn(),
}))

jest.mock('../../../hooks/useOrgUnitAncestorNames.js', () => ({
    __esModule: true,
    default: jest.fn(),
}))

jest.mock('../../../hooks/useOptionSet.js', () => ({
    __esModule: true,
    default: jest.fn(),
}))

const mockStore = configureMockStore()

beforeEach(() => {
    useOrgUnitAncestorNames.mockReturnValue({
        idToName: new Map(),
        loading: false,
    })
    useOptionSet.mockReturnValue({ optionSet: null, loading: false })
})

const renderTableData = (layer, store) =>
    renderHook(
        ({ layer }) =>
            useTableData({ layer, sortField: 'name', sortDirection: 'asc' }),
        {
            initialProps: { layer },
            wrapper: ({ children }) => (
                <Provider store={mockStore(store)}>{children}</Provider>
            ),
        }
    )

// Shows the columns as chosen with Columns, by default all of them
const renderWithColumns = (layer, store, keys) => {
    const hook = renderTableData(layer, store)
    const { headers } = hook.result.current
    const config = getColumnConfig(
        headers,
        keys ?? headers.map((h) => h.dataKey)
    )
    hook.rerender({ layer: { ...layer, dataTableColumnConfig: config } })
    return hook
}

// Rows only hold the cells of the shown columns: show them all to check every cell
const renderWithAllColumns = (layer, store) => renderWithColumns(layer, store)

describe('useTableData headers', () => {
    test('gets headers and rows for facility layer', () => {
        const store = {
            aggregations: {},
        }
        const layer = {
            layer: 'facility',
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'facility-1',
                        name: 'Facility 1',
                        type: 'Point',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers, rows, isLoading } = result.current
        expect(headers).toHaveLength(5)
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
            },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0]).toHaveLength(5)
        expect(rows[0]).toMatchObject([
            { value: 'facility-1', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: null, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: 'Point', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('adds an Icon column for a facility layer styled by group set symbol', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'facility',
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'facility-1',
                        name: 'Facility 1',
                        type: 'Point',
                        iconUrl: 'https://server/images/orgunitgroup/1.png',
                        icon: 'https://server/images/orgunitgroup/1.png',
                        group: 'Hospitals',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers, rows } = result.current
        expect(headers).toContainEqual({
            name: 'Icon',
            dataKey: 'icon',
            type: 'string',
            renderer: 'rendericon',
        })
        expect(headers).toContainEqual({
            name: 'Group',
            dataKey: 'group',
            type: 'string',
        })
        expect(headers).not.toContainEqual(
            expect.objectContaining({ dataKey: 'color' })
        )
        expect(rows[0]).toContainEqual(
            expect.objectContaining({
                value: 'https://server/images/orgunitgroup/1.png',
                dataKey: 'icon',
            })
        )
    })

    test('adds a Color column for an orgUnit layer styled by group set color', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'orgUnit',
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'ou-1',
                        name: 'Bo District',
                        type: 'MultiPolygon',
                        level: 2,
                        color: '#ff0000',
                        group: 'Rural',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers } = result.current
        expect(headers).toContainEqual(
            expect.objectContaining({ name: 'Color', dataKey: 'color' })
        )
        expect(headers).toContainEqual(
            expect.objectContaining({ name: 'Group', dataKey: 'group' })
        )
        expect(headers).not.toContainEqual(
            expect.objectContaining({ dataKey: 'icon' })
        )
    })

    test('gets headers and rows for orgUnit layer', () => {
        const store = {
            aggregations: {},
        }
        const layer = {
            layer: 'orgUnit',
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'orgunit-id-1',
                        name: 'OrgUnitName 1',
                        type: 'MultiPolygon',
                        level: 3,
                        parentName: 'Bo',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows, isLoading } = result.current
        expect(headers).toHaveLength(5)
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
            },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0]).toHaveLength(5)
        expect(rows[0]).toMatchObject([
            { value: 'orgunit-id-1', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: 3, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: 'MultiPolygon', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('gets headers and rows for thematic layer', () => {
        const store = {
            aggregations: {},
        }
        const layer = {
            layer: 'thematic',
            dataFilters: null,
            data: [
                {
                    properties: {
                        type: 'Point',
                        id: 'thematicId-1',
                        name: 'Ngelehun CHC',
                        level: 4,
                        parentName: 'Badjia',
                        color: '#FFFFB2',
                        legend: 'Great',
                        range: '90 – 120',
                        value: '106.3',
                        rawValue: 106.3,
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows, isLoading } = result.current
        expect(headers).toHaveLength(9)
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
            },
            { name: 'Value', dataKey: 'rawValue', type: 'number' },
            { name: 'Legend', dataKey: 'legend', type: 'string' },
            { name: 'Range', dataKey: 'range', type: 'string' },
            {
                name: 'Color',
                dataKey: 'color',
                type: 'string',
                renderer: 'rendercolor',
            },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0]).toHaveLength(9)
        expect(rows[0]).toMatchObject([
            { value: 'thematicId-1', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: 4, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: 106.3, dataKey: 'rawValue' },
            { value: 'Great', dataKey: 'legend' },
            { value: '90 – 120', dataKey: 'range' },
            { value: '#FFFFB2', dataKey: 'color' },
            { value: 'Point', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('gets current-period Value/Legend/Range/Color for a timeline thematic layer', () => {
        // The active timeline period is Map.jsx's own local UI state, synced
        // into state.ui.activeTimelinePeriod (not part of the layer config).
        const store = {
            aggregations: {},
            ui: {
                activeTimelinePeriod: { id: '202302', name: 'February 2023' },
            },
        }
        const layer = {
            layer: 'thematic',
            renderingStrategy: 'TIMELINE',
            valuesByPeriod: {
                202301: {
                    'ou-1': {
                        value: '100',
                        rawValue: 100,
                        color: '#aaaaaa',
                        legend: 'Low',
                    },
                },
                202302: {
                    'ou-1': {
                        value: 200,
                        rawValue: 200,
                        color: '#bbbbbb',
                        legend: 'High',
                        range: '150 – 250',
                    },
                },
            },
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'ou-1',
                        name: 'Ngelehun CHC',
                        type: 'Point',
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows } = result.current
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id' },
            { name: 'Org unit', dataKey: 'orgUnitOwn' },
            { name: 'Org unit level', dataKey: 'level' },
            { name: 'Org unit hierarchy', dataKey: 'orgUnitPath' },
            { name: 'Value (current period)', dataKey: 'rawValue' },
            { name: 'Legend (current period)', dataKey: 'legend' },
            { name: 'Range (current period)', dataKey: 'range' },
            { name: 'Color (current period)', dataKey: 'color' },
            { name: 'Geometry type', dataKey: 'type' },
        ])
        expect(rows[0]).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ value: 200, dataKey: 'rawValue' }),
                expect.objectContaining({ value: 'High', dataKey: 'legend' }),
                expect.objectContaining({
                    value: '150 – 250',
                    dataKey: 'range',
                }),
            ])
        )
    })

    test('adds a defaultHidden raw-value-only column for every period, the current one included, for a timeline thematic layer', () => {
        const store = {
            aggregations: {},
            ui: {
                activeTimelinePeriod: { id: '202302', name: 'February 2023' },
            },
        }
        const layer = {
            layer: 'thematic',
            renderingStrategy: 'TIMELINE',
            periods: [
                { id: '202301', name: 'January 2023' },
                { id: '202302', name: 'February 2023' },
            ],
            valuesByPeriod: {
                202301: { 'ou-1': { value: '100', rawValue: 100 } },
                202302: { 'ou-1': { value: '200', rawValue: 200 } },
            },
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'ou-1',
                        name: 'Ngelehun CHC',
                        type: 'Point',
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows } = result.current
        expect(headers).toContainEqual({
            name: 'Value (January 2023)',
            dataKey: 'period_202301_rawValue',
            type: 'number',
            defaultHidden: true,
        })
        expect(headers).toContainEqual({
            name: 'Value (February 2023)',
            dataKey: 'period_202302_rawValue',
            type: 'number',
            defaultHidden: true,
        })
        expect(rows[0]).toContainEqual(
            expect.objectContaining({
                value: 100,
                dataKey: 'period_202301_rawValue',
            })
        )
        expect(rows[0]).toContainEqual(
            expect.objectContaining({
                value: 200,
                dataKey: 'period_202302_rawValue',
            })
        )
    })

    test('split-by-period thematic layer has no current-period column, and shows its period columns, its only data', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'thematic',
            renderingStrategy: 'SPLIT_BY_PERIOD',
            periods: [{ id: '202301', name: 'January 2023' }],
            valuesByPeriod: {
                202301: { 'ou-1': { value: '100', rawValue: 100 } },
            },
            dataFilters: null,
            data: [
                {
                    properties: {
                        id: 'ou-1',
                        name: 'Ngelehun CHC',
                        type: 'Point',
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows } = result.current
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id' },
            { name: 'Org unit', dataKey: 'orgUnitOwn' },
            { name: 'Org unit level', dataKey: 'level' },
            { name: 'Org unit hierarchy', dataKey: 'orgUnitPath' },
            { name: 'Geometry type', dataKey: 'type' },
            {
                name: 'Value (January 2023)',
                dataKey: 'period_202301_rawValue',
            },
        ])
        expect(headers.at(-1).defaultHidden).toBeUndefined()
        expect(rows[0]).not.toContainEqual(
            expect.objectContaining({ dataKey: 'rawValue' })
        )
        expect(rows[0]).toContainEqual(
            expect.objectContaining({
                value: 100,
                dataKey: 'period_202301_rawValue',
            })
        )
    })

    test('gets headers and rows for event layer', () => {
        const store = {
            aggregations: {},
        }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            headers: [
                {
                    name: 'ps',
                    column: 'Program stage',
                    valueType: 'TEXT',
                },
                {
                    name: 'eventdate',
                    column: 'Report date',
                    valueType: 'DATE',
                },
                {
                    name: 'lastupdated',
                    column: 'Last updated on',
                    valueType: 'DATE',
                },
                {
                    name: 'eventstatus',
                    column: 'Event status',
                    valueType: 'TEXT',
                },
                {
                    name: 'oZg33kd9taw',
                    column: 'Gender',
                    valueType: 'TEXT',
                },
            ],

            data: [
                {
                    properties: {
                        id: 'a9712323629',
                        type: 'Point',
                        ps: 'pTo4uMt3xur',
                        eventdate: '2023-05-15 00:00:00.0',
                        lastupdated: '2018-04-12 20:58:51.31',
                        ouname: 'Lumley Hospital',
                        eventstatus: 'ACTIVE',
                        oZg33kd9taw: 'Female',
                        value: 'Female',
                        color: '#ff7f00',
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows, isLoading } = result.current
        expect(headers).toHaveLength(13)
        expect(headers).toMatchObject([
            { name: 'Event ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit ID', dataKey: 'orgUnitId', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
                renderer: 'renderorgunit',
            },
            {
                name: 'Event date',
                dataKey: 'eventdate',
                type: 'date',
                renderer: 'renderdate',
            },
            {
                name: 'Last updated',
                dataKey: 'lastupdated',
                type: 'datetime',
                renderer: 'renderdate',
            },
            { name: 'Event status', dataKey: 'eventstatus', type: 'string' },
            { name: 'Gender', dataKey: 'oZg33kd9taw', type: 'string' },
            { name: 'Legend', dataKey: 'legend', type: 'string' },
            { name: 'Range', dataKey: 'range', type: 'string' },
            { name: 'Color', dataKey: 'color', type: 'string' },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0]).toHaveLength(13)
        expect(rows[0]).toMatchObject([
            { value: 'a9712323629', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitId' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: null, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: '2023-05-15 00:00:00.0', dataKey: 'eventdate' },
            { value: '2018-04-12 20:58:51.31', dataKey: 'lastupdated' },
            { value: 'ACTIVE', dataKey: 'eventstatus' },
            { value: 'Female', dataKey: 'oZg33kd9taw' },
            { value: undefined, dataKey: 'legend' },
            { value: undefined, dataKey: 'range' },
            { value: '#ff7f00', dataKey: 'color' },
            { value: 'Point', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('is not "extending" a server-clustered event layer that has not been forced to client-cluster', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            serverCluster: true,
            isExtended: false,
        }

        const { result } = renderWithAllColumns(layer, store)

        expect(result.current.isLoading).toBe(false)
        expect(result.current.loadingReason).toBeNull()
    })

    test('shows "Loading additional events…" while forceClientCluster reload is in flight', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            serverCluster: true,
            forceClientCluster: true,
            isExtended: false,
        }

        const { result } = renderWithAllColumns(layer, store)

        expect(result.current.isLoading).toBe(true)
        expect(result.current.loadingReason).toBe('Loading additional events…')
    })

    test('treats NUMBER header with optionSet as string type', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            headers: [
                {
                    name: 'AbCdEfGhIjK',
                    column: 'Severity',
                    valueType: 'NUMBER',
                    optionSet: { id: 'xyz123' },
                },
            ],
            data: [
                {
                    properties: {
                        id: 'evt1',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 'high',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers } = result.current
        const severityHeader = headers.find((h) => h.dataKey === 'AbCdEfGhIjK')
        expect(severityHeader.type).toBe('string')
    })

    test('treats NUMBER header without optionSet as number type', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            headers: [
                {
                    name: 'AbCdEfGhIjK',
                    column: 'Score',
                    valueType: 'NUMBER',
                },
            ],
            data: [
                {
                    properties: {
                        id: 'evt2',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 42,
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers } = result.current
        const scoreHeader = headers.find((h) => h.dataKey === 'AbCdEfGhIjK')
        expect(scoreHeader.type).toBe('number')
    })

    test('adds Legend/Range/Color columns for an event layer styled by a numeric data item', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            styleDataItem: { id: 'AbCdEfGhIjK' },
            legend: {
                items: [
                    {
                        name: 'Low',
                        color: '#aaaaaa',
                        startValue: 0,
                        endValue: 50,
                        colorGroup: 0,
                    },
                    {
                        name: 'High',
                        color: '#bbbbbb',
                        startValue: 50,
                        endValue: 100,
                        colorGroup: 1,
                    },
                ],
            },
            headers: [
                { name: 'AbCdEfGhIjK', column: 'Score', valueType: 'NUMBER' },
            ],
            data: [
                {
                    properties: {
                        id: 'evt1',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 75,
                        value: 75,
                        color: '#bbbbbb',
                        colorGroup: 1,
                    },
                },
            ],
        }
        layer.data = addLegendProperties(layer.data, layer.legend, {})

        const { result } = renderWithAllColumns(layer, store)

        const { headers, rows } = result.current
        expect(headers).toContainEqual({
            name: 'Legend',
            dataKey: 'legend',
            type: 'string',
        })
        expect(headers).toContainEqual({
            name: 'Range',
            dataKey: 'range',
            type: 'string',
            defaultHidden: true,
        })
        expect(rows[0]).toContainEqual(
            expect.objectContaining({ value: 'High', dataKey: 'legend' })
        )
        expect(rows[0]).toContainEqual(
            expect.objectContaining({ value: '50 – 100', dataKey: 'range' })
        )
    })

    test('formats an event layer’s Range using the layer’s own legendDecimalPlaces', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            styleDataItem: { id: 'AbCdEfGhIjK' },
            legendDecimalPlaces: 1,
            legend: {
                items: [
                    {
                        name: 'High',
                        color: '#bbbbbb',
                        startValue: 50.256,
                        endValue: 100.789,
                        colorGroup: 0,
                    },
                ],
            },
            headers: [
                { name: 'AbCdEfGhIjK', column: 'Score', valueType: 'NUMBER' },
            ],
            data: [
                {
                    properties: {
                        id: 'evt1',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 75,
                        value: 75,
                        color: '#bbbbbb',
                        colorGroup: 0,
                    },
                },
            ],
        }
        layer.data = addLegendProperties(layer.data, layer.legend, {
            legendDecimalPlaces: layer.legendDecimalPlaces,
        })

        const { result } = renderWithAllColumns(layer, store)

        expect(result.current.rows[0]).toContainEqual(
            expect.objectContaining({ value: '50.3 – 100.8', dataKey: 'range' })
        )
    })

    test('leaves Range empty for an event layer styled by a non-numeric (option set) data item', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            styleDataItem: { id: 'AbCdEfGhIjK', optionSet: { id: 'os1' } },
            legend: {
                items: [{ name: 'Yes', color: '#00ff00', colorGroup: 0 }],
            },
            headers: [
                { name: 'AbCdEfGhIjK', column: 'Answer', valueType: 'TEXT' },
            ],
            data: [
                {
                    properties: {
                        id: 'evt1',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 'Yes',
                        value: 'Yes',
                        color: '#00ff00',
                        colorGroup: 0,
                    },
                },
            ],
        }
        layer.data = addLegendProperties(layer.data, layer.legend, {})

        const { result } = renderWithAllColumns(layer, store)

        const { rows } = result.current
        expect(rows[0]).toContainEqual(
            expect.objectContaining({ value: 'Yes', dataKey: 'legend' })
        )
        expect(rows[0]).toContainEqual(
            expect.objectContaining({ value: undefined, dataKey: 'range' })
        )
    })

    test('gets headers and rows for EE population layer', () => {
        const store = {
            aggregations: {
                eelayerid: {
                    boOU: {
                        mean: 47.34593724212383,
                        sum: 851090.567864418,
                    },
                    bombaliOU: {
                        mean: 27.347820392739166,
                        sum: 585872.3562736511,
                    },
                },
            },
        }

        const layer = {
            layer: 'earthEngine',
            aggregationType: ['sum', 'mean'],
            legend: {
                title: 'Population',
            },
            id: 'eelayerid',
            dataFilters: null,
            data: [
                {
                    id: 'boOU',
                    properties: {
                        type: 'Polygon',
                        id: 'boOu',
                        name: 'Bo',
                    },
                },
                {
                    id: 'bombaliOU',
                    properties: {
                        type: 'Polygon',
                        id: 'bombaliOU',
                        name: 'Bombali',
                    },
                },
            ],
        }
        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows, isLoading } = result.current

        expect(headers).toHaveLength(7)
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
            },
            {
                name: 'Sum Population',
                dataKey: 'sum',
                // roundFn: Function.prototype,
                type: 'number',
            },
            {
                name: 'Mean Population',
                dataKey: 'mean',
                // roundFn: Function.prototype,
                type: 'number',
            },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(headers[4].roundFn).toBeInstanceOf(Function)
        expect(headers[5].roundFn).toBeInstanceOf(Function)
        expect(rows).toHaveLength(2)
        expect(rows[0]).toHaveLength(7)
        expect(rows[0]).toMatchObject([
            { value: 'boOu', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: null, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: 851091, dataKey: 'sum' },
            { value: 47.35, dataKey: 'mean' },
            { value: 'Polygon', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('gets headers and rows for EE population age groups layer', () => {
        const store = {
            aggregations: {
                eelayerid: {
                    badijaOU: {
                        M_0_mean: 0.4416957503717281,
                        M_0_sum: 279.5934099853039,
                        M_1_mean: 1.667343524395007,
                        M_1_sum: 1055.4284509420395,
                        M_5_mean: 1.8668244672235907,
                        M_5_sum: 1181.699887752533,
                        mean: 3.975863741990326,
                        sum: 2516.7217486798763,
                    },
                    baomaOU: {
                        M_0_mean: 0.6669754306043404,
                        M_0_sum: 1012.4687036573887,
                        M_1_mean: 2.517744771694477,
                        M_1_sum: 3821.9365634322166,
                        M_5_mean: 2.818359887764859,
                        M_5_sum: 4278.270309627056,
                        mean: 6.003080090063677,
                        sum: 9112.675576716661,
                    },
                },
            },
        }

        const layer = {
            layer: 'earthEngine',
            name: 'Population age groups',
            aggregationType: ['sum', 'mean'],
            id: 'eelayerid',
            legend: {
                title: 'Population age groups',
                groups: [
                    {
                        id: 'M_0',
                        name: 'Male 0 - 1 years',
                    },
                    {
                        id: 'M_1',
                        name: 'Male 1 - 4 years',
                    },
                    {
                        id: 'M_5',
                        name: 'Male 5 - 9 years',
                    },
                ],
                items: [
                    {
                        color: '#fee5d9',
                        from: 0,
                        to: 10,
                        name: '0 - 10',
                    },
                    {
                        color: '#fcbba1',
                        from: 10,
                        to: 20,
                        name: '10 - 20',
                    },
                    {
                        color: '#fc9272',
                        from: 20,
                        to: 30,
                        name: '20 - 30',
                    },
                    {
                        color: '#fb6a4a',
                        from: 30,
                        to: 40,
                        name: '30 - 40',
                    },
                    {
                        color: '#de2d26',
                        from: 40,
                        to: 50,
                        name: '40 - 50',
                    },
                    {
                        color: '#a50f15',
                        from: 50,
                        name: '> 50',
                    },
                ],
            },
            data: [
                {
                    id: 'badijaOU',
                    properties: {
                        type: 'Polygon',
                        id: 'boOU',
                        name: 'Badija',
                    },
                },
                {
                    type: 'Feature',
                    id: 'baomaOU',
                    properties: {
                        type: 'Polygon',
                        id: 'baomaOU',
                        name: 'Baoma',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)
        const { headers, rows, isLoading } = result.current

        expect(headers).toHaveLength(7)
        expect(headers).toMatchObject([
            { name: 'Org unit ID', dataKey: 'id', type: 'string' },
            { name: 'Org unit', dataKey: 'orgUnitOwn', type: 'string' },
            { name: 'Org unit level', dataKey: 'level', type: 'number' },
            {
                name: 'Org unit hierarchy',
                dataKey: 'orgUnitPath',
                type: 'orgUnit',
            },
            {
                name: 'Sum Population Age Groups',
                dataKey: 'sum',
                // roundFn: Function.prototype,
                type: 'number',
            },
            {
                name: 'Mean Population Age Groups',
                dataKey: 'mean',
                // roundFn: Function.prototype,
                type: 'number',
            },
            { name: 'Geometry type', dataKey: 'type', type: 'string' },
        ])
        expect(headers[4].roundFn).toBeInstanceOf(Function)
        expect(headers[5].roundFn).toBeInstanceOf(Function)
        expect(rows).toHaveLength(2)
        expect(rows[0]).toHaveLength(7)
        expect(rows[0]).toMatchObject([
            { value: 'boOU', dataKey: 'id' },
            { value: undefined, dataKey: 'orgUnitOwn' },
            { value: null, dataKey: 'level' },
            { value: undefined, dataKey: 'orgUnitPath' },
            { value: 2517, dataKey: 'sum' },
            { value: 3.976, dataKey: 'mean' },
            { value: 'Polygon', dataKey: 'type' },
        ])
        expect(isLoading).toBe(false)
    })

    test('gets headers and rows for a geoJsonUrl layer, labeling the synthetic color property "Color"', () => {
        const store = { aggregations: {} }
        const layer = {
            layer: 'geoJsonUrl',
            dataFilters: null,
            data: [
                {
                    geometry: { type: 'Point' },
                    properties: {
                        id: 'feature-1',
                        name: 'Feature 1',
                        color: '#ff0000',
                    },
                },
            ],
        }

        const { result } = renderWithAllColumns(layer, store)

        const { headers, rows } = result.current
        expect(headers).toContainEqual({
            name: 'Color',
            dataKey: 'color',
            type: 'string',
            renderer: 'rendercolor',
        })
        expect(rows[0]).toContainEqual(
            expect.objectContaining({ value: '#ff0000', dataKey: 'color' })
        )
    })
})

describe('useTableData load error', () => {
    test('shows the error of a layer that failed to load, not a wait for its statistics', () => {
        const { result } = renderTableData(
            {
                id: 'ee1',
                layer: 'earthEngine',
                aggregationType: ['sum'],
                loadError: 'Earth Engine is not available',
            },
            { aggregations: {} }
        )

        expect(result.current.error).toEqual({
            title: 'Data table not available',
            description: 'Earth Engine is not available',
        })
        expect(result.current.isLoading).toBeFalsy()
    })
})

describe('useTableData shown columns', () => {
    const store = { aggregations: {} }
    const layer = {
        layer: 'orgUnit',
        dataFilters: null,
        legend: { items: [] },
        data: [
            {
                properties: {
                    id: 'ou-1',
                    name: 'Bo',
                    orgUnitOwn: 'O6uvpzGd5pu',
                    orgUnitPath: '/ImspTQPwCqd/O6uvpzGd5pu',
                    type: 'Polygon',
                    legend: 'Group A',
                    color: '#ff0000',
                },
            },
        ],
    }
    const cellKeys = (result) => result.current.rows[0].map((c) => c.dataKey)

    test('rows hold the shown columns, plus the row id and the color the Legend cell draws', () => {
        const { result } = renderTableData(layer, store)

        expect(result.current.visibleHeaders.map((h) => h.dataKey)).toEqual([
            'orgUnitOwn',
            'legend',
        ])
        expect(cellKeys(result)).toEqual([
            'id',
            'orgUnitOwn',
            'legend',
            'color',
        ])
    })

    test.each([
        [
            'filtered',
            {
                dataFilters: {
                    type: { type: 'text', operator: 'in', values: ['Point'] },
                },
            },
        ],
        ['sorted', { dataTableSort: { sortField: 'type' } }],
    ])('a %s column hidden by default stays shown', (_, props) => {
        const { result } = renderTableData({ ...layer, ...props }, store)

        expect(result.current.visibleHeaders.map((h) => h.dataKey)).toEqual([
            'orgUnitOwn',
            'legend',
            'type',
        ])
    })

    test('a column shown with Columns gets its cells', () => {
        const { result } = renderWithColumns(layer, store, [
            'orgUnitOwn',
            'type',
        ])

        expect(cellKeys(result)).toEqual(['id', 'orgUnitOwn', 'color', 'type'])
    })

    test('org unit hierarchy names are looked up only while that column is shown', () => {
        renderTableData(layer, store)
        expect(useOrgUnitAncestorNames.mock.lastCall[0]).not.toContain(
            '/ImspTQPwCqd/O6uvpzGd5pu'
        )

        renderWithColumns(layer, store, ['orgUnitOwn', 'orgUnitPath'])
        expect(useOrgUnitAncestorNames.mock.lastCall[0]).toContain(
            '/ImspTQPwCqd/O6uvpzGd5pu'
        )
    })
})

describe('useTableData sorting', () => {
    const mockLayer = {
        id: 'test-layer',
        layer: 'thematic',
        dataFilters: null,
        data: [
            { id: '1', properties: { name: 'Item A', rawValue: 10 } },
            { id: '2', properties: { name: 'Item B', rawValue: 5 } },
            { id: '3', properties: { name: 'Item C', rawValue: undefined } },
            { id: '4', properties: { name: 'Item D', rawValue: 15 } },
            { id: '5', properties: { name: 'Item E', rawValue: undefined } },
        ],
    }

    test('sorts numeric values in ascending order with undefined/null first', () => {
        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: mockLayer,
                    sortField: 'rawValue',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const valueColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'rawValue')?.value
        )
        expect(valueColumn).toEqual([null, null, 5, 10, 15])
    })

    test('sorts numeric values in descending order with undefined/null at end', () => {
        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: mockLayer,
                    sortField: 'rawValue',
                    sortDirection: 'desc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const valueColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'rawValue')?.value
        )
        expect(valueColumn).toEqual([15, 10, 5, null, null])
    })

    test('sorts string values in ascending order with undefined first', () => {
        const layerWithStringData = {
            id: 'test-layer',
            layer: 'thematic',
            dataFilters: null,
            data: [
                { id: '1', properties: { orgUnitOwn: 'Zebra', value: 10 } },
                { id: '2', properties: { orgUnitOwn: 'Apple', value: 5 } },
                { id: '3', properties: { orgUnitOwn: undefined, value: 20 } },
                { id: '4', properties: { orgUnitOwn: 'Banana', value: 15 } },
            ],
        }

        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: layerWithStringData,
                    sortField: 'orgUnitOwn',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const nameColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'orgUnitOwn')?.value
        )
        expect(nameColumn).toEqual([undefined, 'Apple', 'Banana', 'Zebra'])
    })

    test('sorts string values in descending order with undefined at end', () => {
        const layerWithStringData = {
            id: 'test-layer',
            layer: 'thematic',
            dataFilters: null,
            data: [
                { id: '1', properties: { orgUnitOwn: 'Zebra', value: 10 } },
                { id: '2', properties: { orgUnitOwn: 'Apple', value: 5 } },
                { id: '3', properties: { orgUnitOwn: undefined, value: 20 } },
                { id: '4', properties: { orgUnitOwn: 'Banana', value: 15 } },
            ],
        }

        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: layerWithStringData,
                    sortField: 'orgUnitOwn',
                    sortDirection: 'desc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const nameColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'orgUnitOwn')?.value
        )
        expect(nameColumn).toEqual(['Zebra', 'Banana', 'Apple', undefined])
    })

    test('handles multiple undefined values correctly', () => {
        const layerWithManyUndefined = {
            id: 'test-layer',
            layer: 'thematic',
            dataFilters: null,
            data: [
                { id: '1', properties: { name: 'Item A', rawValue: 10 } },
                {
                    id: '2',
                    properties: { name: 'Item B', rawValue: undefined },
                },
                {
                    id: '3',
                    properties: { name: 'Item C', rawValue: undefined },
                },
                { id: '4', properties: { name: 'Item D', rawValue: 5 } },
            ],
        }

        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: layerWithManyUndefined,
                    sortField: 'rawValue',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const valueColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'rawValue')?.value
        )
        expect(valueColumn).toEqual([null, null, 5, 10])
    })

    test('handles all undefined values', () => {
        const layerWithAllUndefined = {
            id: 'test-layer',
            layer: 'thematic',
            dataFilters: null,
            data: [
                {
                    id: '1',
                    properties: { name: 'Item A', rawValue: undefined },
                },
                {
                    id: '2',
                    properties: { name: 'Item B', rawValue: undefined },
                },
                {
                    id: '3',
                    properties: { name: 'Item C', rawValue: undefined },
                },
            ],
        }

        const store = {
            aggregations: {},
        }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: layerWithAllUndefined,
                    sortField: 'rawValue',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const valueColumn = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'rawValue')?.value
        )
        expect(valueColumn).toEqual([null, null, null])
    })

    test('falls back to natural (index) order when sortField is null', () => {
        const layerInInputOrder = {
            id: 'test-layer',
            layer: 'thematic',
            dataFilters: null,
            data: [
                {
                    properties: { id: '1', orgUnitOwn: 'Item C', rawValue: 3 },
                },
                {
                    properties: { id: '2', orgUnitOwn: 'Item A', rawValue: 1 },
                },
                {
                    properties: { id: '3', orgUnitOwn: 'Item B', rawValue: 2 },
                },
            ],
        }
        const store = { aggregations: {} }
        const { result } = renderHook(
            () =>
                useTableData({
                    layer: layerInInputOrder,
                    sortField: null,
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        )

        const names = result.current.rows.map(
            (row) => row.find((c) => c.dataKey === 'orgUnitOwn')?.value
        )
        expect(names).toEqual(['Item C', 'Item A', 'Item B'])
    })
})

describe('useTableData option sets', () => {
    const store = { aggregations: {} }

    const renderTableData = (layer) =>
        renderHook(
            () =>
                useTableData({
                    layer,
                    sortField: 'name',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore(store)}>{children}</Provider>
                ),
            }
        ).result

    test('exposes optionSet on event columns for the options filter to name the values', () => {
        const layer = {
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            headers: [
                {
                    name: 'AbCdEfGhIjK',
                    column: 'Case classification',
                    valueType: 'TEXT',
                    optionSet: 'xyz123',
                },
            ],
            data: [
                {
                    properties: {
                        id: 'evt1',
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        AbCdEfGhIjK: 'CONFIRMED',
                    },
                },
            ],
        }

        const { current } = renderTableData(layer)

        const header = current.headers.find((h) => h.dataKey === 'AbCdEfGhIjK')
        expect(header.optionSet).toBe('xyz123')
    })

    describe('sorting by an option set column', () => {
        const DISCHARGE = 'fWIAEtYVEGk'
        const layer = {
            id: 'events',
            layer: 'event',
            dataFilters: null,
            isExtended: true,
            headers: [
                {
                    name: DISCHARGE,
                    column: 'Mode of Discharge',
                    valueType: 'TEXT',
                    optionSet: 'iDFPKpFTiVw',
                },
            ],
            data: ['Died', 'Absconded', undefined, 'Other', 'Discharged'].map(
                (value, i) => ({
                    properties: {
                        id: `evt${i}`,
                        type: 'Point',
                        ouname: 'Test OU',
                        eventdate: '2023-01-01',
                        [DISCHARGE]: value,
                    },
                })
            ),
        }
        const optionSet = {
            id: 'iDFPKpFTiVw',
            options: ['Discharged', 'Died', 'Transferred', 'Absconded'].map(
                (name) => ({ name })
            ),
        }

        const sortByDischarge = (sortDirection) => {
            const hook = renderHook(
                ({ layer }) =>
                    useTableData({
                        layer,
                        sortField: DISCHARGE,
                        sortDirection,
                    }),
                {
                    initialProps: { layer },
                    wrapper: ({ children }) => (
                        <Provider store={mockStore(store)}>{children}</Provider>
                    ),
                }
            )
            const { headers } = hook.result.current
            const config = getColumnConfig(
                headers,
                headers.map((h) => h.dataKey)
            )
            hook.rerender({
                layer: { ...layer, dataTableColumnConfig: config },
            })
            return hook.result.current.rows.map(
                (row) => row.find((c) => c.dataKey === DISCHARGE).value
            )
        }

        test('fetches the option set of the sorted column', () => {
            sortByDischarge('asc')
            expect(useOptionSet).toHaveBeenLastCalledWith('iDFPKpFTiVw')
        })

        test('sorts in the option set order, values outside it as the lowest with empty cells', () => {
            useOptionSet.mockReturnValue({ optionSet, loading: false })
            expect(sortByDischarge('asc')).toEqual([
                undefined,
                'Other',
                'Discharged',
                'Died',
                'Absconded',
            ])
            expect(sortByDischarge('desc')).toEqual([
                'Absconded',
                'Died',
                'Discharged',
                undefined,
                'Other',
            ])
        })

        test('sorts alphabetically until the option set has loaded', () => {
            expect(sortByDischarge('asc')).toEqual([
                undefined,
                'Absconded',
                'Died',
                'Discharged',
                'Other',
            ])
        })

        test('sorts alphabetically while another option set is loaded', () => {
            useOptionSet.mockReturnValue({
                optionSet: { ...optionSet, id: 'otherSet' },
                loading: false,
            })
            expect(sortByDischarge('asc')).toEqual([
                undefined,
                'Absconded',
                'Died',
                'Discharged',
                'Other',
            ])
        })
    })
})

describe('useTableData loading', () => {
    test('loads until the org unit names are in, so rows show names and keep their order', () => {
        useOrgUnitAncestorNames.mockReturnValue({
            idToName: new Map(),
            loading: true,
        })
        const layer = {
            layer: 'thematic',
            dataFilters: null,
            data: [{ id: 'ou1', properties: { name: 'Bo', id: 'ou1' } }],
        }

        const { result } = renderHook(
            () =>
                useTableData({
                    layer,
                    sortField: 'name',
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore({ aggregations: {} })}>
                        {children}
                    </Provider>
                ),
            }
        )

        expect(result.current.isLoading).toBe(true)
    })
})

describe('useTableData errors', () => {
    test.each(['facility', 'event', 'thematic'])(
        'a %s layer without rows shows the no-data message',
        (layerType) => {
            const layer = { layer: layerType, dataFilters: null, data: [] }

            const { result } = renderHook(
                () =>
                    useTableData({
                        layer,
                        sortField: 'name',
                        sortDirection: 'asc',
                    }),
                {
                    wrapper: ({ children }) => (
                        <Provider store={mockStore({ aggregations: {} })}>
                            {children}
                        </Provider>
                    ),
                }
            )

            expect(result.current.rows).toBeNull()
            expect(result.current.error).toEqual({
                title: 'No data to show',
                description:
                    'This layer has no features for its current settings.',
            })
        }
    )

    const renderExternalLayer = (data) =>
        renderHook(
            () =>
                useTableData({
                    layer: { layer: 'geoJsonUrl', dataFilters: null, data },
                    sortField: null,
                    sortDirection: 'asc',
                }),
            {
                wrapper: ({ children }) => (
                    <Provider store={mockStore({ aggregations: {} })}>
                        {children}
                    </Provider>
                ),
            }
        ).result

    test('an external layer without features says so', () => {
        expect(renderExternalLayer([]).current.error.description).toBe(
            'This external layer has no features.'
        )
    })

    test('an external layer mixing geometry types has no table', () => {
        const result = renderExternalLayer([
            { geometry: { type: 'Point' }, properties: { name: 'A' } },
            { geometry: { type: 'LineString' }, properties: { name: 'B' } },
        ])
        expect(result.current.error).toEqual({
            title: 'Data table not available',
            description:
                'The data table cannot show an external layer with more than one geometry type.',
        })
    })
})
