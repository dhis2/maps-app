import { EventLayer } from '../elements/event_layer.js'
import {
    MENU_HEIGHT,
    IFRAME_HEADER_HEIGHT,
    GLOBAL_HEADER_HEIGHT,
    assertMapPosition,
    getMaps,
} from '../elements/map_canvas.js'
import { ThematicLayer } from '../elements/thematic_layer.js'
import { CURRENT_YEAR, EXTENDED_TIMEOUT } from '../support/util.js'

Cypress.on('uncaught:exception', (err) => {
    if (
        err.message.includes(
            'ResizeObserver loop completed with undelivered notifications.'
        )
    ) {
        return false
    }
})

const map = {
    id: 'eDlFx0jTtV9',
    name: 'ANC: LLITN Cov Chiefdom this year',
    downloadFileNamePrefix: 'ANC LLITN Cov Chiefdom this year',
    cardTitle: 'ANC LLITN coverage',
}

// Finds the column by name, since the columns modal can hide or move it
const checkCell = ({ row = 0, column }, assertCell) =>
    cy
        .getByDataTest('bottom-panel')
        .findByDataTest('dhis2-uicore-datatablecellhead')
        .then(($heads) => {
            const index = [...$heads].findIndex((head) =>
                head.querySelector(
                    `[data-test="data-table-column-sort-button-${column}"]`
                )
            )
            cy.getByDataTest('bottom-panel')
                .findByDataTest('dhis2-uicore-tablebody')
                .find('tr')
                .eq(row)
                .find('td')
                .eq(index)
                .should(assertCell)
        })

const checkTableCell = ({ row, column, expectedContent }) =>
    checkCell({ row, column }, ($cell) =>
        expect($cell).to.contain(expectedContent)
    )

const checkEmptyTableCell = ({ row, column }) =>
    checkCell({ row, column }, ($cell) =>
        expect($cell.text().trim()).to.equal('')
    )

const openColumnFilter = (column) =>
    cy.get(`button[aria-label="Filter by ${column}"]`).click()

// Clicking the operator already chosen leaves the menu open, over the fields under it
const chooseOperator = (operator) =>
    cy.get('[role="combobox"][aria-labelledby]').then(($select) => {
        if ($select.text().trim() !== operator) {
            cy.wrap($select).click()
            cy.get(`[role="option"][aria-label="${operator}"]`).click()
        }
    })

const filterNumberColumn = (column, operator, value) => {
    openColumnFilter(column)
    chooseOperator(operator)
    cy.getByDataTest('data-table-filter-value').find('input').type(value)
    cy.getByDataTest('data-table-filter-apply').click()
}

const filterContaining = (column, text) => {
    openColumnFilter(column)
    cy.getByDataTest('data-table-filter-value').find('input').type(text)
    cy.getByDataTest('data-table-filter-apply').click()
}

const filterPickedValue = (column, label, operator = 'is one of') => {
    openColumnFilter(column)
    chooseOperator(operator)
    cy.getByDataTest('data-table-filter-values-list')
        .contains('label', label)
        .click()
    cy.getByDataTest('data-table-filter-apply').click()
}

const showAllColumns = () => {
    cy.getByDataTest('data-table-column-picker-button').click()
    cy.getByDataTest('dhis2-uicore-transfer-actions-addall').click()
    cy.getByDataTest('columns-modal-apply').click()
}

describe('data table', () => {
    it('opens data table for a Thematic layer and filters and sorts', () => {
        const viewportHeight = Cypress.config('viewportHeight')
        const expectedBottoms1 = [viewportHeight]
        const expectedHeights1 = [
            GLOBAL_HEADER_HEIGHT,
            IFRAME_HEADER_HEIGHT,
        ].map((h) => viewportHeight - h - MENU_HEIGHT)

        cy.visit(`/#/${map.id}`)
        cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')

        // Check that the map resizes properly
        assertMapPosition(expectedBottoms1, expectedHeights1)

        cy.getByDataTest('moremenubutton').first().click()

        cy.getByDataTest('more-menu')
            .find('li')
            .not('.disabled')
            .should('have.length', 6)

        cy.get('.backdrop').last().click()
        cy.getByDataTest('layer-data-table-button').first().click()

        // Check that the bottom panel is present
        cy.getByDataTest('bottom-panel').should('be.visible')

        // Check that the map resizes properly
        cy.getByDataTest('bottom-panel')
            .invoke('height')
            .then((height) => {
                const expectedBottoms2 = [viewportHeight - height]
                const expectedHeights2 = [
                    GLOBAL_HEADER_HEIGHT,
                    IFRAME_HEADER_HEIGHT,
                ].map((h) => viewportHeight - h - MENU_HEIGHT - height)
                assertMapPosition(expectedBottoms2, expectedHeights2)
            })

        // Collapse the Layers Panel to give the table more width
        cy.getByDataTest('layers-toggle-button').click()

        // Org unit, Value and Legend show by default, then the row actions
        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-datatablecellhead')
            .should('have.length', 4)

        // Filter by Org unit
        filterContaining('Org unit', 'bar')

        // Check that the filter returned the correct number of rows
        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 7)

        // Confirm that the sort order is initially ascending by Name
        checkTableCell({
            row: 0,
            column: 'Org unit',
            expectedContent: 'Bargbe',
        })
        checkTableCell({
            row: 6,
            column: 'Org unit',
            expectedContent: 'Upper Bambara',
        })

        // Sort by name (descending)
        cy.getByDataTest('data-table-column-sort-button-Org unit').click()
        cy.getByDataTest('data-table-column-sort-button-Org unit').click()

        // Sorting can shift the virtualized table's scroll position
        // (possibly an internal react-virtuoso quirk)
        // so we reset to top before asserting on row indices below
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        // Confirm that the rows are sorted by Name descending
        checkTableCell({
            row: 0,
            column: 'Org unit',
            expectedContent: 'Upper Bambara',
        })
        checkTableCell({
            row: 6,
            column: 'Org unit',
            expectedContent: 'Bargbe',
        })

        // Filter by Value (numeric)
        filterNumberColumn('Value', 'greater than (>)', '26')

        // Check that the (combined) filter returned the correct number of rows
        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 5)

        // Sort by value
        cy.getByDataTest('data-table-column-sort-button-Value').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        // Check that the rows are sorted by Value ascending
        checkTableCell({ row: 0, column: 'Value', expectedContent: '35' })
        checkTableCell({ row: 4, column: 'Value', expectedContent: '76' })

        cy.getByDataTest('layers-toggle-button').click()

        // Close the datatable
        cy.getByDataTest('layer-data-table-button').first().click()

        // Check that the bottom panel is closed
        cy.getByDataTest('bottom-panel').should('not.exist')

        // Check that the map resizes properly
        assertMapPosition(expectedBottoms1, expectedHeights1)
    })

    it('opens the data table from the View menu, with filter chips and the columns modal', () => {
        const rows = () =>
            cy
                .getByDataTest('bottom-panel')
                .findByDataTest('dhis2-uicore-tablebody')
                .findByDataTest('dhis2-uicore-datatablerow')
        const toggleFromViewMenu = () => {
            cy.getByDataTest('view-menu').click()
            cy.getByDataTest('view-menu-toggle-data-table')
                .should('not.have.class', 'disabled')
                .click()
        }
        const columnHeader = (name) =>
            cy.get(`[data-test="data-table-column-sort-button-${name}"]`)
        const updateColumns = () =>
            cy.getByDataTest('columns-modal-apply').click()

        cy.visit(`/#/${map.id}`)
        cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
        cy.getByDataTest('layercard')
            .contains(map.cardTitle, EXTENDED_TIMEOUT)
            .should('be.visible')

        toggleFromViewMenu()
        cy.getByDataTest('bottom-panel').should('be.visible')
        cy.getByDataTest('layer-data-table-button')
            .first()
            .should('have.attr', 'aria-pressed', 'true')

        // A filter shows as a chip; removing the chip clears it
        filterContaining('Org unit', 'bar')
        rows().should('have.length', 7)
        cy.getByDataTest('data-table-filter-chip-orgUnitOwn').should(
            'contain',
            'Org unit'
        )
        cy.getByDataTest('data-table-filter-chip-orgUnitOwn-remove').click()
        cy.getByDataTest('data-table-filters-bar').should('not.exist')

        // The columns modal hides a column, and resets to the default ones
        cy.getByDataTest('data-table-column-picker-button').click()
        cy.getByDataTest('dhis2-uicore-transfer-pickedoptions')
            .contains('Value')
            .click()
        cy.getByDataTest(
            'dhis2-uicore-transfer-actions-removeindividual'
        ).click()
        updateColumns()
        columnHeader('Value').should('not.exist')

        cy.getByDataTest('data-table-column-picker-button').click()
        cy.getByDataTest('columns-modal-reset').click()
        updateColumns()
        columnHeader('Value').should('exist')

        // The View menu hides the table and brings it back
        toggleFromViewMenu()
        cy.getByDataTest('bottom-panel').should('not.exist')
        toggleFromViewMenu()
        cy.getByDataTest('bottom-panel').should('be.visible')
    })

    it('zooms the map to a row, and shows a popup feature in the table', () => {
        const orgUnit = 'Upper Bambara'
        const rows = () =>
            cy
                .getByDataTest('bottom-panel')
                .findByDataTest('dhis2-uicore-tablebody')
                .findByDataTest('dhis2-uicore-datatablerow')

        cy.visit(`/#/${map.id}`)
        cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
        cy.getByDataTest('layercard')
            .contains(map.cardTitle, EXTENDED_TIMEOUT)
            .should('be.visible')
        cy.getByDataTest('layer-data-table-button').first().click()

        // Zoom to feature fits the map to the row's org unit: the map centre is in it
        filterContaining('Org unit', orgUnit)
        rows().should('have.length', 1)
        cy.getByDataTest('data-table-row-zoom').click()
        // eslint-disable-next-line cypress/no-unnecessary-waiting
        cy.wait(1500)
        getMaps().click('center')
        cy.get('.maplibregl-popup', EXTENDED_TIMEOUT).should('contain', orgUnit)

        // Without the filter the row is far down the list: the table scrolls to it
        cy.getByDataTest('data-table-filter-chip-orgUnitOwn-remove').click()
        rows().should('have.length.greaterThan', 10)
        rows().contains(orgUnit).should('not.exist')
        cy.getByDataTest('popup-show-in-data-table').click()
        rows().contains(orgUnit, EXTENDED_TIMEOUT).should('be.visible')
    })

    it('opens data table for an Event layer', () => {
        cy.visit('/')

        const EvenLayer = new EventLayer()

        EvenLayer.openDialog('Events')
            .selectProgram('Inpatient morbidity and mortality')
            .validateStage('Inpatient morbidity and mortality')
            .selectTab('Period')
            .selectStartEndDates()
            .typeStartDate(`${CURRENT_YEAR - 1}-01-01`)
            .typeEndDate(`${CURRENT_YEAR - 1}-01-03`)
            .addToMap()

        EvenLayer.validateDialogClosed(true)

        EvenLayer.validateCardTitle('Inpatient morbidity and mortality')

        cy.getByDataTest('layer-data-table-button').first().click()

        cy.getByDataTest('bottom-panel').should('be.visible')

        // Collapse the Layers Panel to give the table more width
        cy.getByDataTest('layers-toggle-button').click()

        // Data elements the layer isn't styled or labelled by start hidden
        cy.getByDataTest('data-table-column-sort-button-Age in years').should(
            'not.exist'
        )
        showAllColumns()
        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-datatablecellhead')
            .should('have.length', 16)

        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-datatablecellhead')
            .contains('Age in years', { matchCase: false })
            .should('be.visible')

        // Filter by Org unit
        const ouName = 'Moyowa'
        filterPickedValue('Org unit', ouName)

        // Check that all the rows have Org unit Moyowa
        checkTableCell({ row: 0, column: 'Org unit', expectedContent: ouName })
        checkTableCell({ row: 2, column: 'Org unit', expectedContent: ouName })

        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 3)

        // Filter by Mode of Discharge
        filterPickedValue('Mode of Discharge', 'Absconded')

        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 1)

        openColumnFilter('Mode of Discharge')
        cy.getByDataTest('data-table-filter-clear').click()

        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 3)

        // Mode of Discharge sorts in its option set's order, not alphabetically
        cy.getByDataTest(
            'data-table-column-sort-button-Mode of Discharge'
        ).click({ scrollBehavior: 'center' })
        ;['Discharged', 'Died', 'Absconded'].forEach((expectedContent, row) =>
            checkTableCell({
                row,
                column: 'Mode of Discharge',
                expectedContent,
            })
        )

        // Filter by Age in years (numeric)
        filterNumberColumn('Age in years', 'less than (<)', '51')

        // Check that the filter returned the correct number of rows
        cy.getByDataTest('bottom-panel')
            .findByDataTest('dhis2-uicore-tablebody')
            .findByDataTest('dhis2-uicore-datatablerow')
            .should('have.length', 2)

        // Sort by Age in years, centred, as the pinned row actions cover the right edge
        cy.getByDataTest('data-table-column-sort-button-Age in years').click({
            scrollBehavior: 'center',
        })

        // Confirm that the rows are sorted by Age in years ascending
        // (the first click on a new column always sorts ascending)
        checkTableCell({ row: 0, column: 'Age in years', expectedContent: '6' })
        checkTableCell({
            row: 1,
            column: 'Age in years',
            expectedContent: '32',
        })
    })

    it('sorts empty values first when ascending and last when descending', () => {
        cy.visit('/')

        const ThemLayer = new ThematicLayer()

        const INDICATOR_NAME = 'Measles Coverage <1y'

        ThemLayer.openDialog('Thematic')
            .selectItemType('Indicators')
            .selectIndicatorGroup('Immunization')
            .selectIndicator(INDICATOR_NAME)
            .selectTab('Period')
            .selectPeriodType({
                periodType: 'MONTHLY',
                periodDimension: 'fixed',
                n: 3, // April
                y: CURRENT_YEAR,
            })
            .selectTab('Org Units')
            .unselectOu('Sierra Leone')
            .selectOu('Bonthe')
            .unselectOuLevel('District')
            .selectOuLevel('Facility')
            .selectTab('Style')
            .selectIncludeNoDataOU()
            .addToMap()

        ThemLayer.validateDialogClosed(true)
        ThemLayer.validateCardTitle(INDICATOR_NAME)

        // Open the data table
        cy.getByDataTest('layer-data-table-button').first().click()

        // Check that the bottom panel is present
        cy.getByDataTest('bottom-panel').should('be.visible')

        // Collapse the Layers Panel to give the table more width
        cy.getByDataTest('layers-toggle-button').click()

        // Range starts hidden beside Legend
        showAllColumns()

        // Confirm that the sort order is initially ascending by Name
        checkTableCell({
            row: 0,
            column: 'Org unit',
            expectedContent: 'Bendu CHC',
        })

        // First click on a new column always sorts ascending: empty values first
        cy.getByDataTest('data-table-column-sort-button-Value').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        checkEmptyTableCell({ row: 0, column: 'Value' })

        // Sort descending by Value: empty values last
        cy.getByDataTest('data-table-column-sort-button-Value').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        checkTableCell({
            row: 0,
            column: 'Org unit',
            expectedContent: 'Gbamgbama CHC',
        })
        checkTableCell({ row: 0, column: 'Value', expectedContent: '117.98' })

        checkTableCell({
            row: 5,
            column: 'Org unit',
            expectedContent: 'Tihun CHC',
        })
        checkTableCell({ row: 5, column: 'Value', expectedContent: '28.63' })

        checkEmptyTableCell({ row: 6, column: 'Value' })

        // Third click on the same column cycles back to natural (unsorted)
        // order - there's no dedicated Index column/button any more
        cy.getByDataTest('data-table-column-sort-button-Value').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        // Sort by Range ascending: "No data" org units, without a range, first
        cy.getByDataTest('data-table-column-sort-button-Range').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        checkEmptyTableCell({ row: 0, column: 'Range' })

        // Sort by Range descending: as the layer card lists the classes, "No data" last
        cy.getByDataTest('data-table-column-sort-button-Range').click()

        // Reset scroll position after sorting - see comment above
        cy.get('[data-testid="virtuoso-scroller"]').scrollTo('top', {
            ensureScrollable: false,
        })

        checkTableCell({ row: 0, column: 'Range', expectedContent: '90 – 120' })
        checkTableCell({ row: 5, column: 'Range', expectedContent: '0 – 40' })
        checkEmptyTableCell({ row: 6, column: 'Range' })
    })
})
