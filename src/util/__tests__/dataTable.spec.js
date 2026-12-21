import {
    FILTER_DATE,
    FILTER_NUMBER,
    FILTER_TEXT,
    FILTER_TIME,
    ORG_UNIT_ID_DATA_KEY,
    ORG_UNIT_LEVEL_DATA_KEY,
    RENDERER_BOOLEAN,
    RENDERER_COLOR,
    RENDERER_EVENT_STATUS,
    RENDERER_DATE,
    RENDERER_GEOMETRY,
    RENDERER_ICON,
    RENDERER_ORG_UNIT,
    RENDERER_ORG_UNIT_NAME,
    TYPE_DATE,
    TYPE_DATETIME,
    TYPE_NUMBER,
    TYPE_ORG_UNIT,
    TYPE_STRING,
    TYPE_TIME,
} from '../../constants/dataTable.js'
import {
    buildFeatureIndex,
    getActiveDataTableLayerId,
    getDataTableLayers,
    getFilterType,
    getNextSorting,
    getPanelHeights,
    getRowId,
    isHighlightedRow,
    hasActiveDataTableFilters,
    isDataTableOpen,
    isFilterable,
    isListOnlyColumn,
    isMonospaceColumn,
    isNamedValueColumn,
    isPresetValueColumn,
    shouldClearFeatureHighlight,
} from '../dataTable.js'

describe('shouldClearFeatureHighlight', () => {
    test('clears when leaving to no element (cursor exits the window)', () => {
        expect(shouldClearFeatureHighlight({ relatedTarget: null })).toBe(true)
    })

    test('does not clear when hovering to an adjacent row cell (TD)', () => {
        expect(
            shouldClearFeatureHighlight({ relatedTarget: { tagName: 'TD' } })
        ).toBe(false)
    })

    test('clears when leaving to a non-TD element', () => {
        expect(
            shouldClearFeatureHighlight({ relatedTarget: { tagName: 'DIV' } })
        ).toBe(true)
    })
})

describe('isHighlightedRow', () => {
    const feature = { id: 'ou1', layerId: 'layer1' }

    test("is the highlighted feature's row in its own layer's table", () => {
        expect(
            isHighlightedRow({ feature, rowId: 'ou1', layerId: 'layer1' })
        ).toBe(true)
    })

    test.each([
        ['another row', { feature, rowId: 'ou2', layerId: 'layer1' }],
        ['another layer', { feature, rowId: 'ou1', layerId: 'layer2' }],
        ['no highlight', { feature: null, rowId: 'ou1', layerId: 'layer1' }],
        [
            'a row without id',
            {
                feature: { layerId: 'layer1' },
                rowId: undefined,
                layerId: 'layer1',
            },
        ],
    ])('is not %s', (_, args) => {
        expect(isHighlightedRow(args)).toBe(false)
    })
})

describe('getRowId', () => {
    test('returns the id-keyed cell value when present', () => {
        const row = [
            { dataKey: 'name', value: 'Foo' },
            { dataKey: 'id', value: 'abc123' },
        ]
        expect(getRowId(row)).toBe('abc123')
    })

    test('falls back to the first cell itemId when there is no id cell', () => {
        const row = [{ dataKey: 'name', value: 'Foo', itemId: 'xyz789' }]
        expect(getRowId(row)).toBe('xyz789')
    })
})

describe('getNextSorting', () => {
    test('clicking an unsorted column starts at ascending', () => {
        expect(
            getNextSorting('name', { sortField: null, sortDirection: 'asc' })
        ).toEqual({ sortField: 'name', sortDirection: 'asc' })
    })

    test('clicking the ascending-sorted column moves to descending', () => {
        expect(
            getNextSorting('name', { sortField: 'name', sortDirection: 'asc' })
        ).toEqual({ sortField: 'name', sortDirection: 'desc' })
    })

    test('clicking the descending-sorted column clears back to natural order', () => {
        expect(
            getNextSorting('name', { sortField: 'name', sortDirection: 'desc' })
        ).toEqual({ sortField: null, sortDirection: 'asc' })
    })

    test('clicking a different column restarts the cycle at ascending', () => {
        expect(
            getNextSorting('type', { sortField: 'name', sortDirection: 'desc' })
        ).toEqual({ sortField: 'type', sortDirection: 'asc' })
    })
})

describe('isFilterable', () => {
    test('allows numeric and string columns', () => {
        expect(isFilterable('number')).toBe(true)
        expect(isFilterable('string')).toBe(true)
    })

    test('excludes columns with no type (no known filter UI for them)', () => {
        expect(isFilterable(undefined)).toBe(false)
    })
})

describe('hasActiveDataTableFilters', () => {
    test('is false when nothing is filtered', () => {
        expect(hasActiveDataTableFilters({ dataFilters: {} })).toBe(false)
    })

    test('is true when a column filter is set', () => {
        expect(
            hasActiveDataTableFilters({ dataFilters: { name: 'foo' } })
        ).toBe(true)
    })
})

describe('buildFeatureIndex', () => {
    test('indexes features by properties.id when present', () => {
        const data = [{ properties: { id: 'a' } }, { properties: { id: 'b' } }]
        const index = buildFeatureIndex(data)
        expect(index.get('a')).toBe(data[0])
        expect(index.get('b')).toBe(data[1])
    })

    test('falls back to the feature’s own top-level id', () => {
        const feature = { id: 'a', properties: {} }
        expect(buildFeatureIndex([feature]).get('a')).toBe(feature)
    })

    test('skips features with no id anywhere', () => {
        const index = buildFeatureIndex([{ properties: {} }])
        expect(index.size).toBe(0)
    })

    test('returns an empty index for missing/empty data', () => {
        expect(buildFeatureIndex(undefined).size).toBe(0)
        expect(buildFeatureIndex([]).size).toBe(0)
    })
})

describe('getPanelHeights', () => {
    test('clamps the table height to the window, minus header/toolbar', () => {
        const result = getPanelHeights({
            windowHeight: 800,
            dataTableHeight: 1000,
            isCollapsed: false,
            headerHeight: 50,
            toolbarHeight: 50,
            controlsHeight: 32,
        })
        expect(result).toEqual({
            maxHeight: 700,
            collapsedHeight: 32,
            displayHeight: 700,
        })
    })

    test('uses the saved height as-is when it already fits', () => {
        const result = getPanelHeights({
            windowHeight: 800,
            dataTableHeight: 300,
            isCollapsed: false,
            headerHeight: 50,
            toolbarHeight: 50,
            controlsHeight: 32,
        })
        expect(result.displayHeight).toBe(300)
    })

    test('collapses to just the controls height, regardless of the saved height', () => {
        const result = getPanelHeights({
            windowHeight: 800,
            dataTableHeight: 300,
            isCollapsed: true,
            headerHeight: 50,
            toolbarHeight: 50,
            controlsHeight: 32,
        })
        expect(result.displayHeight).toBe(32)
    })
})

describe('getFilterType', () => {
    test.each([
        [TYPE_NUMBER, FILTER_NUMBER],
        [TYPE_DATE, FILTER_DATE],
        [TYPE_DATETIME, FILTER_DATE],
        [TYPE_TIME, FILTER_TIME],
        [TYPE_STRING, FILTER_TEXT],
        [TYPE_ORG_UNIT, FILTER_TEXT],
    ])('gives a %s column a %s condition', (type, filterType) => {
        expect(getFilterType({ type })).toBe(filterType)
    })
})

describe('isNamedValueColumn', () => {
    test.each([
        [{ renderer: RENDERER_ORG_UNIT }, true],
        [{ renderer: RENDERER_ORG_UNIT_NAME }, true],
        [{ renderer: RENDERER_BOOLEAN }, true],
        [{ renderer: RENDERER_EVENT_STATUS }, true],
        [{ renderer: RENDERER_ICON }, true],
        [{ optionSet: { id: 'os1' } }, true],
        [{ renderer: RENDERER_DATE }, false],
        [{}, false],
    ])('%j is %s', (header, isNamed) => {
        expect(isNamedValueColumn(header)).toBe(isNamed)
    })
})

describe('isPresetValueColumn', () => {
    test.each([
        [{ optionSet: { id: 'os1' } }, true],
        [{ renderer: RENDERER_BOOLEAN }, true],
        [{ renderer: RENDERER_EVENT_STATUS }, true],
        [{ renderer: RENDERER_GEOMETRY }, true],
        [{ renderer: RENDERER_COLOR }, true],
        [{ renderer: RENDERER_ICON }, true],
        [{ dataKey: 'legend' }, true],
        [{ dataKey: 'range' }, true],
        [{ dataKey: 'group' }, true],
        [{ dataKey: ORG_UNIT_LEVEL_DATA_KEY }, true],
        [{ renderer: RENDERER_ORG_UNIT_NAME }, false],
        [{ dataKey: 'ouBoundary' }, false],
        [{ dataKey: 'rawValue' }, false],
    ])('%j is %s', (header, isPreset) => {
        expect(isPresetValueColumn(header)).toBe(isPreset)
    })
})

describe('isListOnlyColumn', () => {
    test.each([
        [{ renderer: RENDERER_COLOR }, true],
        [{ renderer: RENDERER_ICON }, true],
        [{ renderer: RENDERER_BOOLEAN }, false],
        [{ dataKey: 'legend' }, false],
    ])('%j is %s', (header, isListOnly) => {
        expect(isListOnlyColumn(header)).toBe(isListOnly)
    })
})

describe('isMonospaceColumn', () => {
    test.each([
        [{ dataKey: 'id' }, true],
        [{ dataKey: ORG_UNIT_ID_DATA_KEY }, true],
        [{ dataKey: 'color', renderer: RENDERER_COLOR }, true],
        [{ dataKey: 'name' }, false],
    ])('%j is %s', (header, isMonospace) => {
        expect(isMonospaceColumn(header)).toBe(isMonospace)
    })
})

describe('data table state', () => {
    const state = (activeLayerId, isPanelVisible = true) => ({
        activeLayerId,
        isPanelVisible,
    })

    test('the panel is open while it is visible with a table in it', () => {
        expect(isDataTableOpen(state('a'))).toBe(true)
        expect(isDataTableOpen(state('a', false))).toBe(false)
        expect(isDataTableOpen(state(null))).toBe(false)
    })

    test('the table on screen is the one shown last', () => {
        expect(getActiveDataTableLayerId(state('a'))).toBe('a')
        expect(getActiveDataTableLayerId(state(null, false))).toBe(null)
    })

    test('lists every layer of a type with a table, loaded or not, as its table says why it has no rows', () => {
        const mapViews = [
            { id: 'a', layer: 'thematic', isLoaded: true, data: [] },
            { id: 'b', layer: 'thematic', isLoaded: false },
            { id: 'c', layer: 'trackedEntity', isLoaded: true, data: [] },
            { id: 'd', layer: 'event', isLoaded: true, data: [] },
            { id: 'e', layer: 'earthEngine', isLoaded: true, loadError: 'x' },
        ]
        expect(getDataTableLayers(mapViews).map((l) => l.id)).toEqual([
            'a',
            'b',
            'd',
            'e',
        ])
    })
})
