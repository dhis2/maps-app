import { EXTENDED_TIMEOUT } from '../support/util.js'

const preview = String(Cypress.env('preview'))

const THEMATIC = 'MDfsQXA2VR1'
const SAVED_COLUMNS = 'yYaagMvoVTE'
const TRACKED_ENTITIES = 'NhDM6wSdwqM'

const openMap = (mapId) => {
    cy.visit(`/#/${mapId}`)
    // Visiting the same hash doesn't reload, and open menus would stay in the way
    cy.reload()
    cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
    cy.wait(4000)
}

const openTable = (mapId = THEMATIC) => {
    openMap(mapId)
    cy.getByDataTest('moremenubutton').first().click()
    cy.contains(
        '[data-test="more-menu"] li',
        'Show data table',
        EXTENDED_TIMEOUT
    )
        .should('not.have.class', 'disabled')
        .click()
    cy.getByDataTest('bottom-panel')
        .findByDataTest('dhis2-uicore-datatablerow', EXTENDED_TIMEOUT)
        .should('have.length.greaterThan', 0)
    cy.wait(2500)
}

const unionRect = (els) => {
    const rects = els.map((el) => el.getBoundingClientRect())
    return {
        left: Math.min(...rects.map((r) => r.left)),
        top: Math.min(...rects.map((r) => r.top)),
        right: Math.max(...rects.map((r) => r.right)),
        bottom: Math.max(...rects.map((r) => r.bottom)),
    }
}

const closeAlerts = () =>
    cy.get('body').then(($b) => {
        const buttons = $b.find('[data-test="dhis2-uicore-alertbar-dismiss"]')
        if (buttons.length) {
            cy.wrap(buttons).click({ multiple: true, force: true })
            cy.wait(600)
        }
    })

const marks = []

// Draws a red rectangle around all the given elements
const mark = (query) =>
    query.then(($els) => {
        const r = unionRect([...$els])
        const pad = 4
        cy.document().then((doc) => {
            const box = doc.createElement('div')
            box.className = 'tmp-highlight'
            Object.assign(box.style, {
                position: 'fixed',
                left: `${r.left - pad}px`,
                top: `${r.top - pad}px`,
                width: `${r.right - r.left + 2 * pad}px`,
                height: `${r.bottom - r.top + 2 * pad}px`,
                border: '3px solid #e5001c',
                borderRadius: '6px',
                boxShadow: '0 0 0 2px rgba(255,255,255,0.9)',
                zIndex: 2147483647,
                pointerEvents: 'none',
                boxSizing: 'border-box',
            })
            doc.body.appendChild(box)
            marks.push(r)
        })
    })

const clearMarks = () => {
    cy.document().then((doc) =>
        doc.querySelectorAll('.tmp-highlight').forEach((el) => el.remove())
    )
    cy.then(() => marks.splice(0))
}

// Screenshot cropped to the context element, or to the marks with a margin
const shoot = (name, { context, margin = { x: 160, y: 110 } } = {}) => {
    closeAlerts()
    const take = (r) =>
        cy.window().then((win) => {
            const x = Math.max(0, Math.floor(r.left - margin.x))
            const y = Math.max(0, Math.floor(r.top - margin.y))
            const right = Math.min(
                win.innerWidth,
                Math.ceil(r.right + margin.x)
            )
            const bottom = Math.min(
                win.innerHeight,
                Math.ceil(r.bottom + margin.y)
            )
            // Tooltips left open by the last click would cover the area
            const style = win.document.createElement('style')
            style.textContent =
                '[data-test="dhis2-uicore-tooltip-content"] { display: none !important; }'
            win.document.head.appendChild(style)
            cy.wait(300)
            cy.screenshot(name, {
                capture: 'viewport',
                clip: { x, y, width: right - x, height: bottom - y },
                overwrite: true,
            })
            cy.then(() => style.remove())
        })
    if (context) {
        context.then(($els) => take(unionRect([...$els])))
    } else {
        cy.then(() =>
            take({
                left: Math.min(...marks.map((r) => r.left)),
                top: Math.min(...marks.map((r) => r.top)),
                right: Math.max(...marks.map((r) => r.right)),
                bottom: Math.max(...marks.map((r) => r.bottom)),
            })
        )
    }
    clearMarks()
}

const panel = () => cy.getByDataTest('bottom-panel')
const headerCells = () =>
    panel().find('[data-test="dhis2-uicore-datatablecellhead"]')
const firstColumn = () =>
    panel().then(($p) => {
        const cells = [
            $p[0].querySelector('[data-test="dhis2-uicore-datatablecellhead"]'),
            ...$p[0].querySelectorAll(
                '[data-test="dhis2-uicore-tablebody"] tr td:first-child'
            ),
        ].filter(Boolean)
        return cy.wrap(cells)
    })
const toolbar = () => panel().find('button[aria-label="Collapse"]').parent()

const mapMenu = () => {
    cy.get('canvas')
        .first()
        .then(($c) => {
            cy.get('canvas')
                .first()
                .rightclick($c.width() / 2, $c.height() / 2)
        })
    return cy.getByDataTest('context-menu', EXTENDED_TIMEOUT)
}

const hierarchyFilter = () => {
    cy.getByDataTest('layers-toggle-button').click()
    cy.getByDataTest('data-table-column-filter-search-Org unit hierarchy')
        .find('input')
        .focus()
    cy.wait(1500)
    return hierarchyPopover()
}
const hierarchyPopover = () =>
    cy
        .getByDataTest('data-table-column-filter-any-Org unit hierarchy')
        .closest('[data-test="dhis2-uicore-popper"]')

const columnList = () => {
    cy.getByDataTest('data-table-column-picker-button').click()
    cy.getByDataTest('data-table-column-picker-select-all').should('exist')
    // The button's tooltip opens after a delay and would cover the list
    cy.wait(800)
    cy.getByDataTest('data-table-column-picker-button')
        .trigger('mouseout', { force: true })
        .trigger('mouseleave', { force: true })
    cy.wait(500)
}
const columnListPopover = () =>
    cy
        .getByDataTest('data-table-column-picker-select-all')
        .closest('[data-test="dhis2-uicore-popper"]')

const layerMenu = () => {
    cy.getByDataTest('moremenubutton').first().click()
    return cy.getByDataTest('more-menu', EXTENDED_TIMEOUT)
}

const DRILL = 'OFjbKmUcffK'

const showLayersPanel = () =>
    cy.get('body').then(($b) => {
        if (!$b.find('[data-test="sortable-layers-list"]:visible').length) {
            cy.getByDataTest('layers-toggle-button').click()
            cy.wait(800)
        }
    })

// The elements of the app's document matching the selectors, for a crop
const appElements = (...selectors) =>
    cy
        .document()
        .then((doc) => selectors.map((selector) => doc.querySelector(selector)))

const drillDown = () => {
    mapMenu()
    cy.getByDataTest('context-menu-drill-down').click()
    cy.wait(6000)
}

// Moves the top layer one place down with the keyboard, as dnd-kit allows
const moveTopLayerDown = () => {
    cy.getByDataTest('sortable-handle').first().focus().type(' ')
    cy.wait(400)
    cy.focused().type('{downarrow}')
    cy.wait(400)
    cy.focused().type(' ')
    cy.wait(3000)
}

const layerCards = () => cy.getByDataTest('sortable-layers-list')

const drillShots = (prefix) => {
    openMap(DRILL)
    showLayersPanel()
    drillDown()
    moveTopLayerDown()
    // Collapsed cards fit both layers in the shot
    cy.getByDataTest('sortable-handle').each(($handle) =>
        cy.wrap($handle).next().click()
    )
    cy.wait(800)
    mark(layerCards())
    shoot(`${prefix}-order`, {
        context: appElements('canvas', '[data-test="layers-panel"]'),
        margin: { x: 0, y: 0 },
    })
    openMap(DRILL)
    showLayersPanel()
    drillDown()
    layerMenu()
    cy.contains('[data-test="more-menu"] li', 'Show data table').click()
    panel()
        .findByDataTest('dhis2-uicore-datatablerow', EXTENDED_TIMEOUT)
        .eq(2)
        .as('row')
    cy.wait(2500)
    cy.get('@row').trigger('mouseover').trigger('mouseenter')
    cy.wait(1000)
    mark(cy.get('@row'))
    shoot(`${prefix}-hover`, {
        context: appElements('canvas', '[data-test="bottom-panel"]'),
        margin: { x: 0, y: 0 },
    })
}

const EMPTY_EVENTS = 'DS4XR7xWOt9'

const emptyLayerShot = (name) => {
    openMap(EMPTY_EVENTS)
    layerMenu()
    cy.contains('[data-test="more-menu"] li', 'Show data table').click()
    cy.wait(4000)
    mark(panel())
    shoot(name, { context: appElements('body'), margin: { x: 0, y: 0 } })
}

const TIMELINE = 'lNdO49lnjka'

const toggleColumn = (dataKey) =>
    cy
        .getByDataTest(`data-table-column-picker-visible-${dataKey}`)
        .find('input')
        .click({ force: true })

const columnShots = (prefix) => {
    openTable()
    mark(headerCells().first())
    shoot(`${prefix}-names`, { context: panel() })

    openMap(TIMELINE)
    layerMenu()
    cy.contains('[data-test="more-menu"] li', 'Show data table').click()
    panel()
        .findByDataTest('dhis2-uicore-datatablerow', EXTENDED_TIMEOUT)
        .should('have.length.greaterThan', 0)
    columnList()
    // Fewer columns, so the period column fits next to the main one
    ;['level', 'orgUnitPath', 'range', 'type'].forEach(toggleColumn)
    toggleColumn('period_202512_rawValue')
    cy.get('body').click(1100, 150)
    cy.wait(800)
    // December 2025, the last of the map's 12 months
    cy.get('.dhis2-map-timeline rect').eq(11).click({ force: true })
    cy.wait(2500)
    mark(
        headerCells().filter(
            ':contains("December 2025"), :contains("current period")'
        )
    )
    mark(cy.get('.dhis2-map-timeline'))
    shoot(`${prefix}-timeline`, {
        context: appElements(
            '.dhis2-map-timeline',
            '[data-test="bottom-panel"]'
        ),
        margin: { x: 0, y: 0 },
    })
}

const GENDER_EVENTS = 'VHXAvJDCcvq'

const rowCountShot = (name) => {
    openTable(GENDER_EVENTS)
    // The org unit names of 19k rows take a few more seconds
    cy.wait(8000)
    mark(panel().contains('rows'))
    shoot(name, { context: toolbar() })
}

const EE_POPULATION = 'H41xCjRPqFG'

const eeMaskShot = (name) => {
    openTable(EE_POPULATION)
    // Earth Engine fills the band columns some seconds after the rows
    panel()
        .find('[data-test="dhis2-uicore-tablebody"] tr td:nth-child(5)', {
            timeout: 120000,
        })
        .first()
        .should(($td) => expect($td.text().trim()).not.to.equal(''))
    cy.wait(2000)
    panel()
        .find('input[placeholder="Search or type > 5, < 8…"]')
        // "Sum Population Age Groups Worldpop Global2", after "Org unit level"
        .eq(1)
        .as('filter')
        .type('> 50000{enter}')
        .blur()
    cy.wait(5000)
    mark(cy.get('@filter'))
    shoot(name, {
        context: appElements('canvas', '[data-test="bottom-panel"]'),
        margin: { x: 0, y: 0 },
    })
}

const FACILITY_TYPE = 'iB2d92gcSFv'
const APGAR_EVENTS = 'yvM3atGSniL'

// The search field under the column name, before the filter popovers
const oldSearch = (name) =>
    panel().find(`[data-test="data-table-column-filter-search-${name}"] input`)

const popover = () => cy.getByDataTest('data-table-filter-popover')

const openFilter = (dataKey) => {
    panel().find(`[data-test="data-table-filter-button-${dataKey}"]`).click()
    popover().should('be.visible')
    cy.wait(500)
}

const chooseCondition = (dataTest, label) => {
    cy.getByDataTest(dataTest)
        .find('[data-test="dhis2-uicore-select-input"]')
        .click()
    cy.contains('[data-test="dhis2-uicore-singleselectoption"]', label).click()
    cy.wait(300)
}

const applyFilter = () => {
    cy.getByDataTest('data-table-filter-apply').click()
    cy.wait(2500)
}

const tableAndMap = () => appElements('canvas', '[data-test="bottom-panel"]')

const popoverShot = (name) => {
    mark(popover())
    shoot(name, {
        context: appElements(
            '[data-test="bottom-panel"]',
            '[data-test="data-table-filter-popover"]'
        ),
        margin: { x: 0, y: 0 },
    })
}

const oldSearchShot = (mapId, column, text, name, { help = true } = {}) => {
    openTable(mapId)
    oldSearch(column).click()
    if (text) {
        // The field re-renders when its dropdown opens
        oldSearch(column).type(`${text}{enter}`, { force: true })
    }
    oldSearch(column).as('search')
    cy.wait(2500)
    if (!help) {
        // The help tooltip of the first column would be cut off at the left
        cy.get('@search')
            .closest('[data-test="data-table-filter-help-reference"]')
            .trigger('mouseout')
        cy.get('@search').blur()
        cy.wait(500)
    }
    mark(cy.get('@search'))
    shoot(name, { context: tableAndMap(), margin: { x: 0, y: 0 } })
    cy.get('body').type('{esc}')
}

// The operator menu stays open: the next shots reload the map
const operatorMenuShot = (name) => {
    openTable()
    openFilter('id')
    operatorSelect().click()
    cy.wait(500)
    mark(operatorMenu())
    shoot(name, {
        context: appElements(
            '[data-test="bottom-panel"]',
            '[data-test="data-table-filter-popover"]',
            '[role="listbox"]'
        ),
        margin: { x: 0, y: 0 },
    })
}

const textShots = (prefix) => {
    openTable()
    openFilter('id')
    cy.getByDataTest('data-table-filter-value')
        .find('input')
        .type('O6uvpzGd5pu')
    popoverShot(`${prefix}-popover`)
    applyFilter()
    mark(panel().find('[data-test="data-table-filter-button-id"]'))
    shoot(`${prefix}-result`, {
        context: tableAndMap(),
        margin: { x: 0, y: 0 },
    })
}

const operatorSelect = () =>
    cy.getByDataTest('data-table-filter-operator').find('[role="combobox"]')

const operatorMenu = () => cy.get('[role="listbox"]')

// Leaves the operator as it is when it already shows the label
const chooseOperator = (label) =>
    operatorSelect().then(($select) => {
        if ($select.text().trim() !== label) {
            cy.wrap($select).click()
            operatorMenu()
                .find('[role="option"]')
                .filter((_, el) => el.textContent.trim() === label)
                .click()
            cy.wait(300)
        }
    })

// The Group column before its value list: a text condition
const groupConditionShot = (name) => {
    openTable(FACILITY_TYPE)
    openFilter('group')
    popoverShot(name)
    cy.get('body').type('{esc}')
}

const setNumberBetween = (dataKey, min, max) => {
    openFilter(dataKey)
    chooseOperator('between')
    cy.getByDataTest('data-table-filter-value').find('input').type(min)
    cy.getByDataTest('data-table-filter-value2').find('input').type(max)
}

// Nothing is picked when the list opens
const pickValues = (labels) => {
    labels.forEach((label) =>
        cy
            .getByDataTest('data-table-filter-values-list')
            .contains('label', label)
            .click()
    )
}

const numberShots = (prefix) => {
    openTable()
    setNumberBetween('rawValue', '2000', '4000')
    popoverShot(`${prefix}-popover`)
    applyFilter()
    mark(panel().find('[data-test="data-table-filter-button-rawValue"]'))
    shoot(`${prefix}-result`, {
        context: tableAndMap(),
        margin: { x: 0, y: 0 },
    })
}

const optionsShots = (prefix) => {
    openTable(FACILITY_TYPE)
    openFilter('group')
    pickValues(['CHP'])
    popoverShot(`${prefix}-popover`)
    applyFilter()
    mark(panel().find('[data-test="data-table-filter-button-group"]'))
    shoot(`${prefix}-result`, {
        context: tableAndMap(),
        margin: { x: 0, y: 0 },
    })
}

const dateShots = (prefix) => {
    openTable(APGAR_EVENTS)
    openFilter('eventdate')
    chooseOperator('between')
    // Typed as digits: the field adds the hyphens
    cy.getByDataTest('data-table-filter-value').find('input').type('20250101')
    cy.getByDataTest('data-table-filter-value2').find('input').type('20250331')
    popoverShot(`${prefix}-popover`)
    applyFilter()
    mark(panel().find('[data-test="data-table-filter-button-eventdate"]'))
    shoot(`${prefix}-result`, {
        context: tableAndMap(),
        margin: { x: 0, y: 0 },
    })
}

// Two filters: Value between 1000 and 2000, and Org unit is not Bombali
const twoFilters = () => {
    openTable()
    setNumberBetween('rawValue', '1000', '2000')
    applyFilter()
    openFilter('orgUnitOwn')
    chooseOperator('is not one of')
    cy.getByDataTest('data-table-filter-values-list')
        .contains('label', 'Bombali')
        .click()
    applyFilter()
}

// The header and the cells of the named columns
const columnCells = (...names) =>
    panel().then(($p) => {
        const heads = [
            ...$p[0].querySelectorAll(
                '[data-test="dhis2-uicore-datatablecellhead"]'
            ),
        ]
        const cells = names.flatMap((name) => {
            const index = heads.findIndex(
                (h) => h.textContent.trim().split('\n')[0].trim() === name
            )
            return [
                heads[index],
                ...$p[0].querySelectorAll(
                    `[data-test="dhis2-uicore-tablebody"] tr td:nth-child(${
                        index + 1
                    })`
                ),
            ]
        })
        return cy.wrap(cells.filter(Boolean))
    })

const legendCellsShot = (name) => {
    openTable()
    mark(columnCells('Legend'))
    mark(columnCells('Color'))
    shoot(name, { context: panel(), margin: { x: 0, y: 0 } })
}

// No row matches: the message in the table body
const noMatchShot = (name) => {
    openTable()
    oldSearch('Org unit').type('zzz{enter}', { force: true })
    cy.get('body').type('{esc}')
    cy.wait(1500)
    mark(
        panel()
            .contains(/No features match|No results found|No matching rows/)
            .parent()
    )
    shoot(name, { context: panel(), margin: { x: 0, y: 0 } })
}

// A condition on the org unit names, in the column that had no filter before
const hierarchyShot = (name) => {
    openTable()
    openFilter('orgUnitPath')
    cy.getByDataTest('data-table-filter-value').find('input').type('Bombali')
    popoverShot(name)
    cy.get('body').type('{esc}')
}

const barShot = (name) => {
    twoFilters()
    // Opening the filters scrolls the table sideways
    panel().find('[data-virtuoso-scroller]').scrollTo('left')
    cy.wait(500)
    // Before the bar, the active filters only show as dots on their buttons
    mark(
        cy.get(
            name.endsWith('before')
                ? '[data-test="bottom-panel"] button[aria-pressed="true"]'
                : '[data-test="data-table-filters-bar"]'
        )
    )
    shoot(name, { context: tableAndMap(), margin: { x: 0, y: 0 } })
}

// The part of the map above the data table
const visibleMap = () =>
    cy.document().then((doc) => {
        const map = doc.querySelector('.dhis2-map').getBoundingClientRect()
        const table = doc
            .querySelector('[data-test="bottom-panel"]')
            .getBoundingClientRect()
        const area = doc.createElement('div')
        Object.assign(area.style, {
            position: 'fixed',
            left: `${map.left + 8}px`,
            top: `${map.top + 8}px`,
            width: `${map.width - 16}px`,
            height: `${table.top - map.top - 16}px`,
            pointerEvents: 'none',
        })
        doc.body.appendChild(area)
        return cy.wrap([area])
    })

// The timeline opens on January 2025: Value (current period) above 2000
const timelineFilterShot = (name) => {
    openTable(TIMELINE)
    oldSearch('Value (current period)').click()
    // The field re-renders when its dropdown opens
    oldSearch('Value (current period)').type('>2000{enter}', { force: true })
    cy.get('body').type('{esc}')
    // The help tooltip would cover the rows
    oldSearch('Value (current period)')
        .blur()
        .closest('[data-test="data-table-filter-help-reference"]')
        .trigger('mouseout')
    cy.wait(4000)
    // Closing an alert resizes the map, so before drawing the boxes
    closeAlerts()
    mark(panel().find('[data-test="dhis2-uicore-tablebody"]'))
    mark(visibleMap())
    shoot(name, { context: tableAndMap(), margin: { x: 0, y: 0 } })
}

// Kailahun is in the middle of the map
const timelinePopupShot = (name) => {
    openMap(TIMELINE)
    closeAlerts()
    cy.get('canvas').first().click('center')
    cy.get('.dhis2-map-popup', EXTENDED_TIMEOUT).should('be.visible')
    // The map pans to fit the pop-up
    cy.wait(2500)
    mark(
        cy
            .get('.dhis2-map-popup div')
            .filter((_, el) => /^Value:/.test(el.textContent))
            .last()
    )
    mark(cy.get('.dhis2-map-label .maplibregl-popup-content'))
    shoot(name, { margin: { x: 160, y: 120 } })
}

// The columns after Org unit hierarchy, where the style columns go
const styleColumns = (names) =>
    panel().then(($p) => {
        const heads = [
            ...$p[0].querySelectorAll(
                '[data-test="dhis2-uicore-datatablecellhead"]'
            ),
        ].map((h) => h.textContent.trim().split('\n')[0].trim())
        return cy.wrap(names.filter((n) => heads.includes(n)))
    })

// Sorted by name, the first rows mix facilities with and without a point location
const facilityShot = (name) => {
    openTable(FACILITY_TYPE)
    closeAlerts()
    cy.window()
        .its('store')
        .invoke('dispatch', { type: 'DATA_TABLE_RESIZE', height: 440 })
    panel()
        .find('[data-test="data-table-column-sort-button-Org unit"]')
        .click()
        .trigger('mouseout')
        .trigger('mouseleave')
    cy.wait(2000)
    styleColumns(['Legend', 'Group', 'Icon']).then((names) =>
        mark(columnCells(...names))
    )
    shoot(name, { context: panel(), margin: { x: 0, y: 0 } })
}

const rangeShot = (name) => {
    openTable(APGAR_EVENTS)
    closeAlerts()
    // Legend and Range are past the right edge of the table
    headerCells()
        .filter(':contains("Range")')
        .first()
        .then(($h) => $h[0].scrollIntoView({ inline: 'end', block: 'nearest' }))
    cy.wait(800)
    mark(columnCells('Legend', 'Range'))
    shoot(name, { context: panel(), margin: { x: 0, y: 0 } })
}

const shots = {
    3832: () => drillShots('3838-before'),
    3838: () => {
        drillShots('3838-after')
        emptyLayerShot('3839-before')
    },
    3839: () => {
        emptyLayerShot('3839-after')
        columnShots('3840-before')
    },
    3840: () => {
        columnShots('3840-after')
        rowCountShot('3842-before')
    },
    3842: () => rowCountShot('3842-after'),
    3844: () => eeMaskShot('3845-before'),
    3845: () => {
        eeMaskShot('3845-after')
        timelineFilterShot('3853-before-filter')
        timelinePopupShot('3853-before-popup')
    },
    3853: () => {
        timelineFilterShot('3853-after-filter')
        timelinePopupShot('3853-after-popup')
        legendCellsShot('3860-before')
        facilityShot('3860-before-facility')
        rangeShot('3860-before-range')
    },
    3860: () => {
        legendCellsShot('3860-after')
        facilityShot('3860-after-facility')
        rangeShot('3860-after-range')
        noMatchShot('3861-before')
    },
    3861: () => noMatchShot('3861-after'),
    3846: () =>
        oldSearchShot(THEMATIC, 'Org unit ID', 'O6uvpzGd5pu', '3847-before', {
            help: false,
        }),
    3847: () => {
        textShots('3847-after')
        operatorMenuShot('3847-after-menu')
        oldSearchShot(THEMATIC, 'Value', '>= 2000 & <= 4000', '3848-before')
    },
    3848: () => {
        numberShots('3848-after')
        groupConditionShot('3850-before')
    },
    3850: () => {
        optionsShots('3850-after')
        hierarchyShot('3850-after-hierarchy')
        oldSearchShot(APGAR_EVENTS, 'Event date', null, '3851-before')
    },
    3851: () => {
        dateShots('3851-after')
        barShot('3852-before')
    },
    3852: () => barShot('3852-after'),
    3817: () => {
        openTable()
        cy.getByDataTest('data-table-selection-filter-button').click()
        cy.wait(600)
        mark(
            cy
                .contains('Not selected')
                .closest('[data-test="dhis2-uicore-popper"]')
                .then(($p) =>
                    $p.add('[data-test="data-table-selection-filter-button"]')
                )
        )
        shoot('3818-before')
    },
    3818: () => {
        openTable()
        mark(headerCells().first())
        shoot('3818-after', { context: panel() })
        mark(firstColumn())
        shoot('3819-before', { context: panel() })
    },
    3819: () => {
        openTable()
        mark(firstColumn())
        shoot('3819-after', { context: panel() })
        openMap(THEMATIC)
        mapMenu()
        mark(cy.getByDataTest('context-menu-zoom-to-selected'))
        shoot('3820-before', { context: cy.getByDataTest('context-menu') })
    },
    3820: () => {
        openMap(THEMATIC)
        mark(mapMenu())
        shoot('3820-after', { context: cy.getByDataTest('context-menu') })
        openTable()
        panel().findByDataTest('dhis2-uicore-datatablerow').eq(1).rightclick()
        mark(cy.getByDataTest('data-table-context-menu', EXTENDED_TIMEOUT))
        shoot('3821-before-row-menu', {
            context: cy.getByDataTest('data-table-context-menu'),
        })
        openMap(THEMATIC)
        mapMenu()
        mark(
            cy.get(
                '[data-test="context-menu-zoom-to-feature"], [data-test="context-menu-zoom-to-layer"]'
            )
        )
        shoot('3821-before-map-menu', {
            context: cy.getByDataTest('context-menu'),
        })
    },
    3821: () => {
        openMap(THEMATIC)
        mark(mapMenu())
        shoot('3821-after', { context: cy.getByDataTest('context-menu') })
        openTable()
        mark(hierarchyFilter())
        shoot('3822-before', { context: hierarchyPopover() })
    },
    3822: () => {
        openTable()
        mark(hierarchyFilter())
        shoot('3822-after', { context: hierarchyPopover() })
        cy.get('body').type('{esc}')
        openTable()
        mark(cy.getByDataTest('data-table-global-search'))
        mark(
            panel().find(
                'button[aria-label="Show only features in current map view"]'
            )
        )
        shoot('3823-before', { context: toolbar() })
    },
    3823: () => {
        openTable()
        mark(
            cy.get(
                '[data-test="bottom-panel"] button[aria-label="Clear filters"], [data-test="bottom-panel"] button[aria-label="Close"]'
            )
        )
        shoot('3823-after', { context: toolbar() })
        mark(panel().find('input[type="color"]').parent())
        shoot('3824-before', { context: toolbar() })
    },
    3824: () => {
        openTable()
        mark(
            cy.get(
                '[data-test="bottom-panel"] button[aria-label="Collapse"], [data-test="data-table-column-picker-button"]'
            )
        )
        shoot('3824-after', { context: toolbar() })
    },
    3825: () => {
        openTable()
        columnList()
        mark(cy.get('[data-test^="data-table-column-picker-pin-"]'))
        shoot('3826-before', { context: columnListPopover() })
    },
    3826: () => {
        openTable()
        columnList()
        mark(cy.get('[data-test^="data-table-column-picker-visible-"]'))
        shoot('3826-after', { context: columnListPopover() })
        cy.get('body').click(1100, 200)
        openTable(SAVED_COLUMNS)
        mark(headerCells())
        shoot('3827-before', { context: panel() })
    },
    3827: () => {
        openTable(SAVED_COLUMNS)
        mark(headerCells())
        shoot('3827-after', { context: panel() })
        openMap(TRACKED_ENTITIES)
        layerMenu()
        mark(cy.contains('[data-test="more-menu"] li', 'Show data table'))
        shoot('3828-before', { context: cy.getByDataTest('more-menu') })
    },
    3828: () => {
        openMap(TRACKED_ENTITIES)
        mark(layerMenu())
        shoot('3828-after', { context: cy.getByDataTest('more-menu') })
    },
}

describe(`DHIS2-21456 screenshots from pr-${preview}`, { retries: 0 }, () => {
    it('takes the screenshots', () => {
        // Matches the browser window, so screenshots don't scroll the app under the highlights
        cy.viewport(1280, 630)
        shots[preview]()
    })
})
