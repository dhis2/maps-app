import { getMaps } from '../elements/map_canvas.js'
import { EXTENDED_TIMEOUT } from '../support/util.js'

Cypress.on('uncaught:exception', () => false)

const SHOT = Cypress.env('shot')
const SIDE = Cypress.env('side') // before | after

const THEMATIC = 'MDfsQXA2VR1'
const EARTH_ENGINE = 'H41xCjRPqFG'
const PR2 = 'nOKGCE8PnRn'
const FACILITIES = 'iB2d92gcSFv'

const openMap = (mapId) => {
    cy.viewport(1280, 630)
    cy.visit(`/#/${mapId}`)
    cy.reload()
    cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
    cy.getByDataTest('layercard', EXTENDED_TIMEOUT).should('exist')
    cy.wait(4000)
}

const card = (name) =>
    cy
        .getByDataTest('layercard')
        .contains(name)
        .parents('[data-test="layercard"]')

// The card button from #3870 on, the More menu before
const showTable = (cardName) => {
    const scope = cardName ? card(cardName) : cy.getByDataTest('layercard').first()
    scope.then(($c) => {
        const button = $c.find('[data-test="layer-data-table-button"]')
        if (button.length) {
            cy.wrap(button).click({ force: true })
        } else {
            cy.wrap($c)
                .find('[data-test="moremenubutton"]')
                .scrollIntoView()
                .click({ force: true })
            cy.getByDataTest('more-menu')
                .contains('li', 'Show data table')
                .click()
        }
    })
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

const shoot = (name, { context, margin = { x: 160, y: 110 }, keepTooltips = false } = {}) => {
    closeAlerts()
    const take = (r) =>
        cy.window().then((win) => {
            const x = Math.max(0, Math.floor(r.left - margin.x))
            const y = Math.max(0, Math.floor(r.top - margin.y))
            const right = Math.min(win.innerWidth, Math.ceil(r.right + margin.x))
            const bottom = Math.min(win.innerHeight, Math.ceil(r.bottom + margin.y))
            const style = win.document.createElement('style')
            if (!keepTooltips) {
                style.textContent =
                    '[data-test="dhis2-uicore-tooltip-content"] { display: none !important; }'
            }
            win.document.head.appendChild(style)
            cy.wait(300)
            cy.screenshot(`${name}-${SIDE}`, {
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
const toolbar = () => panel().find('[class*="dataTableControls"]')
const headerRow = () =>
    panel().find('[data-test="dhis2-uicore-datatablecellhead"]')

const shots = {
    // #3864: column picker and default columns
    3864: () => {
        openMap(THEMATIC)
        showTable()
        mark(headerRow())
        mark(toolbar())
        shoot('3864-table', { context: panel(), margin: { x: 0, y: 0 } })
        cy.getByDataTest('data-table-column-picker-button').click()
        cy.wait(800)
        cy.get('body').then(($b) => {
            const modal = $b.find('[data-test="columns-modal"]')
            if (modal.length) {
                mark(cy.getByDataTest('columns-modal'))
                shoot('3864-picker', { context: cy.getByDataTest('columns-modal'), margin: { x: 12, y: 12 } })
            } else {
                const popover = () =>
                    cy.get('[class*="columnPickerPopover"]').first()
                mark(popover())
                mark(cy.get('[data-test="data-table-column-picker-button"]'))
                shoot('3864-picker', { margin: { x: 12, y: 12 } })
            }
        })
    },
    // #3865: band columns in the modal
    3865: () => {
        openMap(EARTH_ENGINE)
        showTable()
        cy.getByDataTest('data-table-column-picker-button').click()
        cy.getByDataTest('columns-modal').should('be.visible')
        mark(cy.getByDataTest('dhis2-uicore-transfer-sourceoptions'))
        shoot('3865-modal', { context: cy.getByDataTest('columns-modal'), margin: { x: 12, y: 12 } })
    },
    // #3869: layer name or dropdown in the toolbar
    3869: () => {
        openMap(PR2)
        showTable('Stage 1 - Repeatable')
        showTable('ANC 1st visit')
        cy.get('body').then(($b) => {
            if ($b.find('[data-test="data-table-layer-selector"]').length) {
                cy.getByDataTest('data-table-layer-selector')
                    .find('[data-test="dhis2-uicore-select-input"]')
                    .click({ force: true })
                cy.wait(600)
                mark(cy.getByDataTest('data-table-layer-selector'))
                mark(cy.get('[data-test="dhis2-uicore-singleselectoption"]'))
            } else {
                mark(toolbar().find('[class*="activeLayer"], [class*="layerName"], span').first())
            }
        })
        shoot('3869-toolbar', { margin: { x: 120, y: 60 } })
    },
    // #3870: View menu and layer card button
    3870: () => {
        openMap(THEMATIC)
        cy.get('body').then(($b) => {
            if ($b.find('[data-test="view-menu"]').length) {
                cy.getByDataTest('view-menu').click()
                cy.wait(400)
                mark(cy.getByDataTest('view-menu'))
                mark(cy.getByDataTest('view-menu-toggle-data-table'))
            } else {
                cy.getByDataTest('moremenubutton').first().click()
                cy.wait(400)
                mark(cy.contains('[data-test="more-menu"] li', 'Show data table'))
            }
        })
        shoot('3870-menu', { margin: { x: 140, y: 80 } })
        cy.reload()
        cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
        cy.wait(3000)
        cy.getByDataTest('layercard').first().then(($c) => {
            const tb = $c.find('[data-test="layer-data-table-button"]')
            if (tb.length) {
                cy.wrap(tb).click({ force: true })
                cy.wait(2000)
                mark(cy.getByDataTest('layercard').first().find('[data-test="layer-data-table-button"]'))
            } else {
                mark(cy.getByDataTest('layercard').first().find('[data-test="moremenubutton"]'))
            }
        })
        shoot('3870-card', { context: cy.getByDataTest('layercard').first(), margin: { x: 4, y: 4 } })
    },
    // #3871: card after filtering and closing the table
    3871: () => {
        openMap(THEMATIC)
        showTable()
        cy.get('button[aria-label="Filter by Value"]').click()
        cy.getByDataTest('data-table-filter-popover').then(($p) => {
            const link = $p.find('[data-test="data-table-filter-add-condition"]')
            if (link.length) {
                cy.wrap(link).click()
            }
        })
        cy.getByDataTest('data-table-filter-operator')
            .find('[data-test="dhis2-uicore-select-input"]')
            .click()
        cy.contains('[data-test="dhis2-uicore-singleselectoption"]', 'Greater than (>)').click()
        cy.getByDataTest('data-table-filter-value').find('input').type('2000')
        cy.getByDataTest('data-table-filter-apply').click()
        panel().find('button[aria-label="Close"]').click({ force: true })
        cy.wait(1000)
        cy.getByDataTest('layercard').first().then(($c) => {
            const b = $c.find('[data-test="layer-clear-data-filters-button"]')
            if (b.length) {
                mark(cy.wrap(b))
            } else {
                mark(cy.getByDataTest('layercard').first().find('[data-test="moremenubutton"]').parent())
            }
        })
        shoot('3871-card', { context: cy.getByDataTest('layercard').first(), margin: { x: 4, y: 4 } })
    },
    // #3872: pop-up button and the highlighted row
    3872: () => {
        openMap(THEMATIC)
        getMaps().click(500, 320)
        cy.contains('.maplibregl-popup', 'View profile', EXTENDED_TIMEOUT).should('be.visible')
        cy.wait(800)
        cy.contains('.maplibregl-popup', 'View profile').then(($p) => {
            const b = $p.find('[data-test="popup-show-in-data-table"]')
            mark(cy.wrap(b.length ? b : $p.find('button').first()))
        })
        shoot('3872-popup', { margin: { x: 150, y: 110 } })
        cy.get('body').then(($b) => {
            if ($b.find('[data-test="popup-show-in-data-table"]').length) {
                cy.getByDataTest('popup-show-in-data-table').realHover()
                cy.wait(400)
                cy.getByDataTest('popup-show-in-data-table').realClick()
                cy.wait(2500)
                mark(panel().find('tr').filter((i, r) => [...r.querySelectorAll('td')].some((td) => /hovered/.test(td.className))))
                shoot('3872-row', { context: panel(), margin: { x: 0, y: 0 } })
            }
        })
    },
    // #3874: row actions
    3874: () => {
        openMap(FACILITIES)
        showTable()
        cy.wait(2000)
        cy.get('body').then(($b) => {
            if ($b.find('[data-test="data-table-row-zoom"]').length) {
                mark(panel().find('[data-test="data-table-row-zoom"], [data-test="data-table-row-profile"]'))
            } else {
                mark(panel().find('[data-test="dhis2-uicore-datatablecellhead"]').last())
            }
        })
        shoot('3874-rows', { context: panel(), margin: { x: 0, y: 0 } })
    },
}

describe(`screenshot ${SHOT} ${SIDE}`, () => {
    it('takes it', () => {
        shots[SHOT]()
    })
})
