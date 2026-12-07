import { EXTENDED_TIMEOUT } from '../support/util.js'

// side=before runs against the preview below the pull request, side=after against its own
const side = String(Cypress.env('side'))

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
        })
    })

const clearMarks = () =>
    cy.document().then((doc) =>
        doc.querySelectorAll('.tmp-highlight').forEach((el) => el.remove())
    )

// Screenshot cropped to the context element, with a margin
const shoot = (name, context, margin = 24) => {
    closeAlerts()
    context.then(($els) =>
        cy.window().then((win) => {
            const r = unionRect([...$els])
            const x = Math.max(0, Math.floor(r.left - margin))
            const y = Math.max(0, Math.floor(r.top - margin))
            const right = Math.min(win.innerWidth, Math.ceil(r.right + margin))
            const bottom = Math.min(
                win.innerHeight,
                Math.ceil(r.bottom + margin)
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
    )
    clearMarks()
}

const popover = () => cy.getByDataTest('addlayerpopover')

const openPopover = () => {
    cy.viewport(1280, 720)
    cy.visit('/')
    cy.reload()
    cy.getByDataTest('add-layer-button', EXTENDED_TIMEOUT).click()
    popover()
        .find('[data-test="addlayeritem-thematic"]', EXTENDED_TIMEOUT)
        .should('be.visible')
    cy.wait(2000)
}

describe('DHIS2-21453 screenshots', () => {
    it('3879: Add layer popover', () => {
        openPopover()

        if (side === 'before') {
            mark(cy.getByDataTest('addlayerlist'))
            shoot('3879-before', popover())
            return
        }

        const searchAndList = () =>
            cy.get(
                '[data-test="addlayersearch"], [data-test="addlayersourcelist"]'
            )

        mark(searchAndList())
        shoot('3879-after', popover())

        cy.getByDataTest('addlayersearch').find('input').type('buildings')
        cy.getByDataTest('addlayersourcelist')
            .find('[data-test^="addlayeritem-"]')
            .should('have.length', 1)
        cy.wait(500)
        mark(searchAndList())
        shoot('3879-after-search', popover())

        cy.getByDataTest('addlayeritem-building_footprints').click()
        cy.getByDataTest('layeredit', EXTENDED_TIMEOUT)
            .contains('building footprints', { matchCase: false })
            .should('be.visible')
    })
})
