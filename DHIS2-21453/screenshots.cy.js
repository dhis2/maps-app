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
    cy
        .document()
        .then((doc) =>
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

    // after only: the "before" of 3880 is 3879-after.png
    it('3880: layer details', () => {
        // Details an admin can set from 2.44, on maps-app-43-1 (2.43): report the
        // server as 2.44, send the /api/44 calls to /api/43, and answer the details
        // request of Flood GloFAS (glofas-thumbnail.png is next to this spec)
        cy.intercept('GET', '**/api/system/info*', (req) =>
            req.continue((res) => {
                res.body.version = res.body.version.replace(/^2\.43/, '2.44')
            })
        )
        cy.intercept('**/api/44/**', (req) => {
            req.url = req.url.replace('/api/44/', '/api/43/')
        })
        cy.readFile('cypress/integration/glofas-thumbnail.png', 'base64').then(
            (png) =>
                cy.intercept('GET', '**/externalMapLayers?*descriptionUrl*', {
                    externalMapLayers: [
                        {
                            id: 'ZzbBmqEiSD3',
                            description:
                                'Flood forecasts of the Global Flood Awareness System (GloFAS), Copernicus Emergency Management Service.',
                            descriptionUrl:
                                'https://global-flood.emergency.copernicus.eu/',
                            image: `data:image/png;base64,${png}`,
                        },
                    ],
                })
        )
        // The default Earth Engine layers and the three ERA5 precipitation layers
        cy.intercept(
            'GET',
            '**/dataStore/DHIS2_MAPS_APP_CORE/MANAGED_LAYER_SOURCES',
            [
                'projects/sat-io/open-datasets/WORLDPOP/pop',
                'projects/wpgp-global2/assets/agesex_100m',
                'GOOGLE/Research/open-buildings/v3/polygons',
                'USGS/SRTMGL1_003',
                'ECMWF/ERA5_LAND/MONTHLY_AGGR/total_precipitation_sum',
                'ECMWF/ERA5_LAND/WEEKLY_AGGR/total_precipitation_sum',
                'ECMWF/ERA5_LAND/DAILY_AGGR/total_precipitation_sum',
                'ECMWF/ERA5_LAND/MONTHLY_AGGR/temperature_2m',
                'MODIS/006/MCD12Q1',
            ]
        )
        openPopover()

        const details = () => cy.getByDataTest('addlayersource-details')
        const showInfo = (dataTest) =>
            cy
                .getByDataTest(dataTest)
                .find('[data-test="addlayersource-info"]')
                .scrollIntoView()
                .click()
        const popoverAndDetails = () =>
            cy.get(
                '[data-test="addlayerpopover"], [data-test="addlayersource-details"]'
            )
        const rowAndDetails = (dataTest) =>
            cy.get(
                `[data-test="${dataTest}"], [data-test="addlayersource-details"]`
            )

        showInfo('addlayeritem-elevation')
        details().should('contain', 'Spatial resolution')
        cy.wait(500)
        mark(rowAndDetails('addlayeritem-elevation'))
        shoot('3880-after-earth-engine', popoverAndDetails())

        showInfo('addlayeritem-precipitation')
        details().should('contain', 'Monthly, weekly, daily')
        cy.wait(500)
        mark(rowAndDetails('addlayeritem-precipitation'))
        shoot('3880-after-group', popoverAndDetails())

        showInfo('addlayeritem-flood_glofas')
        details().should('contain', 'More information')
        cy.wait(500)
        mark(rowAndDetails('addlayeritem-flood_glofas'))
        shoot('3880-after-external', popoverAndDetails())
    })
})

describe('DHIS2-21453 pins', () => {
    const pinsUrl = () =>
        `${Cypress.env(
            'dhis2BaseUrl'
        )}/api/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES`
    const resetPins = () =>
        cy.request({
            method: 'DELETE',
            url: pinsUrl(),
            failOnStatusCode: false,
        })

    // Also when the test fails: the pins belong to a shared test user
    after(resetPins)

    it('pins: layer pinned, layer type unpinned', () => {
        resetPins()
        cy.request('PUT', pinsUrl(), [
            'thematic',
            'trackedEntity',
            'facility',
            'orgUnit',
            'USGS/SRTMGL1_003',
        ])
        openPopover()
        cy.getByDataTest('addlayerlist')
            .find('[data-test="addlayeritem-elevation"]')
            .should('be.visible')
        // Cypress can't hover: show the tile buttons as a hover does
        cy.getByDataTest('addlayeritem-elevation')
            .find('[data-test="addlayersource-unpin"]')
            .parent()
            .invoke('css', 'opacity', '1')
        mark(
            cy.get(
                '[data-test="addlayerlist"] [data-test="addlayeritem-elevation"]'
            )
        )
        mark(
            cy.get(
                '[data-test="addlayersourcelist"] [data-test="addlayeritem-events"]'
            )
        )
        shoot('3881-after-pins', popover())

        cy.getByDataTest('addlayeritem-events')
            .find('[data-test="addlayersource-info"]')
            .click()
        cy.getByDataTest('addlayersource-details').should(
            'contain',
            'Open user guide'
        )
        cy.wait(500)
        // Row and details in one box, so it doesn't cover the details' pointer
        mark(
            cy.get(
                '[data-test="addlayersourcelist"] [data-test="addlayeritem-events"], [data-test="addlayersource-details"]'
            )
        )
        shoot(
            '3881-after-layer-type-details',
            cy.get(
                '[data-test="addlayerpopover"], [data-test="addlayersource-details"]'
            )
        )
        resetPins()
    })
})

describe('DHIS2-21453 pin order', () => {
    const resetPins = () =>
        cy.request({
            method: 'DELETE',
            url: `${Cypress.env(
                'dhis2BaseUrl'
            )}/api/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES`,
            failOnStatusCode: false,
        })
    const sortable = (label) =>
        cy
            .getByDataTest('addlayerlist')
            .find(`[data-test="addlayeritem-${label}"]`)
            .parent()

    before(resetPins)
    // Also when the test fails: the pins belong to a shared test user
    after(resetPins)

    it('3882: drag a pinned tile', () => {
        openPopover()
        sortable('org_units').realMouseDown({ position: 'center' })
        sortable('org_units').realMouseMove(-70, 0, { position: 'center' })
        // Relative to the tile, already moved by the step above.
        // No screenshot while dragging: it resizes the window, which cancels the drag.
        sortable('org_units').realMouseMove(-470, 0, { position: 'center' })
        sortable('org_units').realMouseUp({ position: 'center' })
        cy.getByDataTest('addlayerlist')
            .find('[data-test^="addlayeritem-"]')
            .first()
            .should('have.attr', 'data-test', 'addlayeritem-org_units')
        cy.wait(800)
        mark(cy.getByDataTest('addlayerlist'))
        shoot('3882-after-dropped', popover())
    })
})

describe('DHIS2-21453 sort', () => {
    const rowsList = () => cy.getByDataTest('addlayersourcelist')
    const rowTexts = () =>
        rowsList()
            .find('[data-test^="addlayeritem-"]')
            .then(($rows) =>
                [...$rows].map((row) => row.innerText.split('\n')[0])
            )
    const tileIds = () =>
        cy
            .getByDataTest('addlayerlist')
            .find('[data-test^="addlayeritem-"]')
            .then(($tiles) => [...$tiles].map((tile) => tile.dataset.test))
    const headerAndList = () =>
        cy.get(
            '[data-test="addlayersearch"], [data-test="addlayersourcelist"], [data-test="managelayersources-button"]'
        )

    beforeEach(() => {
        // Default tiles, without touching the pins the test user saved
        cy.intercept(
            'GET',
            '**/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES',
            { statusCode: 404, body: {} }
        )
    })

    it('3884: sort the list by name', () => {
        openPopover()

        if (side === 'before') {
            mark(headerAndList())
            shoot('sort-before', popover())
            return
        }

        // Step 1: Type by default, catalogue order
        cy.getByDataTest('addlayersort').should('contain', 'Type')
        rowTexts().then((texts) =>
            cy.writeFile('cypress/screenshots/sort-type-order.json', texts)
        )
        tileIds().then((tilesBefore) => {
            // Step 2: Name A to Z, tiles unchanged
            cy.getByDataTest('addlayersort').click()
            cy.getByDataTest('dhis2-uicore-singleselectoption')
                .contains('Name A to Z')
                .click()
            cy.getByDataTest('addlayersort').should('contain', 'Name A to Z')
            rowTexts().then((texts) =>
                cy.writeFile('cypress/screenshots/sort-name-order.json', texts)
            )
            tileIds().should('deep.equal', tilesBefore)
        })
        rowsList().scrollTo('top')
        cy.wait(500)
        mark(
            cy.get(
                '[data-test="addlayersort"], [data-test="addlayersourcelist"]'
            )
        )
        shoot('sort-after', popover())

        // Step 3: search
        cy.getByDataTest('addlayersearch').find('input').type('flood')
        rowsList().find('[data-test^="addlayeritem-"]').should('have.length', 2)
        rowTexts().should('deep.equal', ['CEMS-Flood', 'Flood GloFAS'])

        // Step 4: Escape, reopen
        cy.realPress('Escape')
        popover().should('not.exist')
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('addlayersort').should('contain', 'Name A to Z')
    })
})

describe('DHIS2-21453 layer type images', () => {
    beforeEach(() => {
        // Default tiles, without touching the pins the test user saved
        cy.intercept(
            'GET',
            '**/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES',
            { statusCode: 404, body: {} }
        )
    })

    // The images are made in maps-tools, layer-type-images
    it('3886: tiles and details', () => {
        openPopover()
        cy.getByDataTest('addlayeritem-events')
            .find('[data-test="addlayersource-info"]')
            .click({ force: true })
        cy.getByDataTest('addlayersource-details')
            .find('img')
            .should('be.visible')
        closeAlerts()
        cy.wait(1000)
        cy.getByDataTest('addlayeritem-thematic')
            .parent()
            .parent()
            .then(($tiles) => {
                Object.assign($tiles[0].style, {
                    outline: '3px solid #d32f2f',
                    outlineOffset: '-3px',
                })
            })
        cy.getByDataTest('addlayersource-details').then(($details) => {
            $details[0].style.outline = '3px solid #d32f2f'
        })
        // Away from the tiles, so none shows its hover state
        cy.get('body').realHover({ position: 'bottomRight' })
        cy.wait(300)
        cy.screenshot(`layer-types-${side}`, {
            capture: 'viewport',
            clip: { x: 0, y: 78, width: 1020, height: 410 },
            overwrite: true,
        })
    })
})

describe('DHIS2-21453 Add layer button', () => {
    const button = () => cy.getByDataTest('add-layer-button')
    const buttonAndTiles = () =>
        cy.get('[data-test="add-layer-button"], [data-test="addlayerlist"]')

    beforeEach(() => {
        // Default tiles, without touching the pins the test user saved
        cy.intercept(
            'GET',
            '**/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES',
            { statusCode: 404, body: {} }
        )
        cy.viewport(1280, 720)
        cy.visit('/')
        cy.reload()
        cy.getByDataTest('basemaplistitem', EXTENDED_TIMEOUT).should(
            'be.visible'
        )
        cy.wait(1000)
    })

    it('3883: open popover and keyboard focus', () => {
        // A real click, so the open state shows without the keyboard focus outline
        button().realClick()
        popover()
            .find('[data-test="addlayeritem-thematic"]', EXTENDED_TIMEOUT)
            .should('be.visible')
        button().realHover()
        cy.wait(1000)
        mark(button())
        shoot(`button-${side}-open`, buttonAndTiles())

        if (side === 'after') {
            button().should('have.attr', 'aria-expanded', 'true')
            cy.realPress('Escape')
            popover().should('not.exist')
            button().should('have.attr', 'aria-expanded', 'false')
            cy.realPress(['Shift', 'Tab'])
            cy.realPress('Tab')
            button().should('have.focus')
            mark(button())
            shoot('button-after-focus', button(), 40)
            cy.realPress('Enter')
            popover().should('be.visible')
            button()
                .should('have.attr', 'aria-expanded', 'true')
                .and('have.focus')
        }
    })
})

// preview=3896 gives the "before" of #3897, preview=3897 and 3898 the "after" of each
describe('DHIS2-21453 Manage dialog', () => {
    const preview = String(Cypress.env('preview'))
    const dialog = () => cy.getByDataTest('managelayersourcesmodal')
    const section = (origin) =>
        cy.getByDataTest(`managelayersources-section-${origin}`)
    const choose = (select, label) => {
        cy.getByDataTest(`managelayersources-${select}`).click()
        cy.getByDataTest('dhis2-uicore-singleselectoption')
            .contains(label)
            .click()
    }

    // A red rectangle around the elements, ending where the list stops showing
    const markInList = (query) =>
        query.then(($els) =>
            cy.document().then((doc) => {
                const list = doc
                    .querySelector(
                        '[data-test="managelayersourcesmodal-content"]'
                    )
                    .getBoundingClientRect()
                const actions = doc
                    .querySelector(
                        '[data-test="managelayersourcesmodal-actions"]'
                    )
                    .getBoundingClientRect()
                const r = unionRect([...$els])
                const bottom = Math.min(r.bottom, list.bottom, actions.top - 12)
                const pad = 4
                const box = doc.createElement('div')
                box.className = 'tmp-highlight'
                Object.assign(box.style, {
                    position: 'fixed',
                    left: `${r.left - pad}px`,
                    top: `${r.top - pad}px`,
                    width: `${r.right - r.left + 2 * pad}px`,
                    height: `${bottom - r.top + 2 * pad}px`,
                    border: '3px solid #e5001c',
                    borderRadius: '6px',
                    boxShadow: '0 0 0 2px rgba(255,255,255,0.9)',
                    zIndex: 2147483647,
                    pointerEvents: 'none',
                    boxSizing: 'border-box',
                })
                doc.body.appendChild(box)
            })
        )
    // The menus of the selects leave the page scrolled
    const scrollPageToTop = () =>
        cy.document().then((doc) => {
            doc.scrollingElement.scrollTop = 0
            doc.querySelectorAll('#root, #root *').forEach((el) => {
                if (el.scrollTop && !el.closest('[role="dialog"]')) {
                    el.scrollTop = 0
                }
            })
        })

    beforeEach(() => {
        // @dhis2/ui Select before 10.23.0 measures itself after it closes
        cy.on(
            'uncaught:exception',
            (err) => !err.message.includes('offsetWidth')
        )
        // Default tiles, without touching the pins the test user saved
        cy.intercept(
            'GET',
            '**/userDataStore/DHIS2_MAPS_APP_CORE/PINNED_LAYER_SOURCES',
            { statusCode: 404, body: {} }
        )
        // The default Earth Engine layers, and Events turned off for all users.
        // Answered here and never written: the lists apply to the whole instance.
        cy.intercept(
            'GET',
            '**/dataStore/DHIS2_MAPS_APP_CORE/MANAGED_LAYER_SOURCES',
            [
                'projects/sat-io/open-datasets/WORLDPOP/pop',
                'projects/wpgp-global2/assets/agesex_100m',
                'GOOGLE/Research/open-buildings/v3/polygons',
                'USGS/SRTMGL1_003',
                'ECMWF/ERA5_LAND/MONTHLY_AGGR/total_precipitation_sum',
                'ECMWF/ERA5_LAND/MONTHLY_AGGR/temperature_2m',
                'MODIS/006/MCD12Q1',
            ]
        )
        cy.intercept(
            'GET',
            '**/dataStore/DHIS2_MAPS_APP_CORE/DISABLED_LAYER_SOURCES',
            ['event']
        )
        cy.intercept(
            { method: /POST|PUT/, url: '**/dataStore/DHIS2_MAPS_APP_CORE/**' },
            { statusCode: 200, body: {} }
        )
        openPopover()
        // At 720 px, the screenshot shrinks the window and moves the centred dialog
        cy.viewport(1280, 640)
        cy.getByDataTest('managelayersources-button').click()
        cy.getByDataTest('layersource-checkbox', EXTENDED_TIMEOUT).should(
            'be.visible'
        )
        cy.wait(1000)
    })

    it('3897: before', () => {
        if (preview !== '3896') {
            return
        }
        markInList(
            cy
                .getByDataTest('managelayersourcesmodal-content')
                .children()
                .not(':first-child')
        )
        shoot('3897-before', dialog())
    })

    it('3897: sections', () => {
        if (preview !== '3897') {
            return
        }
        markInList(section('dhis2'))
        shoot('3897-after', dialog())

        section('external').scrollIntoView()
        scrollPageToTop()
        cy.wait(500)
        markInList(section('external'))
        shoot('3897-after-external', dialog())
    })

    it('3898: search, filters and sort', () => {
        if (preview !== '3898') {
            return
        }
        mark(
            cy.get(
                '[data-test="managelayersources-search"], [data-test="managelayersources-type"], [data-test="managelayersources-status"], [data-test="managelayersources-sort"]'
            )
        )
        mark(
            cy.get(
                '[data-test="managelayersources-count"], [data-test="managelayersourcesmodal-button"]'
            )
        )
        shoot('3898-after', dialog())

        choose('type', 'DHIS2')
        choose('status', 'Disabled')
        section('dhis2')
            .find('[data-test="layersource-checkbox"]')
            .should('have.length', 1)
        // Away from the selects, so neither shows its focus ring
        cy.getByDataTest('managelayersourcesmodal-title').click()
        scrollPageToTop()
        cy.wait(500)
        markInList(
            cy.get(
                '[data-test="managelayersources-type"], [data-test="managelayersources-status"], [data-test="managelayersourcesmodal-content"]'
            )
        )
        shoot('3898-after-filters', dialog())
    })

    it('3898: sorted by name', () => {
        if (preview !== '3898') {
            return
        }
        choose('sort', 'Name A to Z')
        cy.getByDataTest('managelayersourcesmodal-content')
            .find('[data-test^="managelayersources-section-"]')
            .should('not.exist')
        cy.getByDataTest('managelayersourcesmodal-content')
            .find('h2')
            .first()
            .should('have.text', 'Building footprints')
        cy.getByDataTest('managelayersourcesmodal-title').click()
        scrollPageToTop()
        cy.wait(500)
        markInList(
            cy.get(
                '[data-test="managelayersources-sort"], [data-test="managelayersourcesmodal-content"]'
            )
        )
        shoot('3898-after-sort', dialog())

        cy.getByDataTest('managelayersourcesmodal-button').click()
        cy.getByDataTest('managelayersources-button').click()
        section('dhis2').should('exist')
        cy.getByDataTest('managelayersources-sort').should('contain', 'Type')
    })
})
