import { EXTENDED_TIMEOUT } from '../support/util.js'

// side=before runs against a preview without the fix, side=after against pr-3889
const side = String(Cypress.env('side'))

const MAPS = [
    { id: 'zURsmYiw1NL', name: 'oct' },
    { id: 'GslN8ZQVUHd', name: 'nov' },
    // RdYlGn, 5 classes requested, 4 classes left
    { id: 'Za8jlYVrS7r', name: 'colors' },
]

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

// Draws a red rectangle around the given elements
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

// Screenshot cropped to the layer panel and the map, below the app toolbars
const shoot = (name) => {
    closeAlerts()
    cy.get('canvas').then(($els) =>
        cy.window().then((win) => {
            const r = unionRect([...$els])
            const x = 0
            const y = Math.floor(r.top)
            const style = win.document.createElement('style')
            style.textContent =
                '[data-test="dhis2-uicore-tooltip-content"] { display: none !important; }'
            win.document.head.appendChild(style)
            cy.wait(300)
            cy.screenshot(name, {
                capture: 'viewport',
                clip: {
                    x,
                    y,
                    width: Math.min(win.innerWidth, Math.ceil(r.right)) - x,
                    height: Math.min(win.innerHeight, Math.ceil(r.bottom)) - y,
                },
                overwrite: true,
            })
            cy.then(() => style.remove())
        })
    )
    cy.document().then((doc) =>
        doc.querySelectorAll('.tmp-highlight').forEach((el) => el.remove())
    )
}

describe(`DHIS2-22790 screenshots (${side})`, { retries: 0 }, () => {
    it('takes the screenshots', () => {
        cy.viewport(1280, 720)
        MAPS.forEach(({ id, name }) => {
            cy.visit(`/#/${id}`)
            // Visiting the same hash doesn't reload, and open menus would stay in the way
            cy.reload()
            cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')
            cy.getByDataTest('layerlegend-item', EXTENDED_TIMEOUT).should(
                'have.length.greaterThan',
                0
            )
            cy.wait(5000)
            mark(cy.getByDataTest('layerlegend'))
            shoot(`3889-${side}-${name}`)
        })
    })
})
