import { EXTENDED_TIMEOUT, getApiBaseUrl } from '../support/util.js'

const MAPS_ADMIN_AUTHORITY_ID = 'F_EXTERNAL_MAP_LAYER_PUBLIC_ADD'
const MAPS_APP_NAMESPACE = 'DHIS2_MAPS_APP_CORE'
const MAPS_APP_KEY_MANAGED_LAYER_SOURCES = 'MANAGED_LAYER_SOURCES'
const LAYER_SOURCES_DEFAULT_MANAGED_LIST = [
    'WorldPop/GP/100m/pop_age_sex_cons_unadj_TOTAL',
    'WorldPop/GP/100m/pop_age_sex_cons_unadj',
    'ECMWF/ERA5_LAND/MONTHLY_AGGR/total_precipitation_sum',
    'ECMWF/ERA5_LAND/MONTHLY_AGGR/temperature_2m',
    'MODIS/006/MCD12Q1',
    'USGS/SRTMGL1_003',
    'GOOGLE/Research/open-buildings/v3/polygons',
]
const LAYER_SOURCES_DEFAULT_MANAGED = LAYER_SOURCES_DEFAULT_MANAGED_LIST.length
const LAYER_SOURCES_DEFAULT_GROUPED = 1
const LAYER_SOURCES_DEFAULT_STANDARD = 6
const LAYER_SOURCES_DEFAULT_ALL =
    LAYER_SOURCES_DEFAULT_MANAGED +
    LAYER_SOURCES_DEFAULT_STANDARD -
    LAYER_SOURCES_DEFAULT_GROUPED

const PINS_ROUTE = `**/userDataStore/${MAPS_APP_NAMESPACE}/PINNED_LAYER_SOURCES`

const resetPins = () =>
    cy.request({
        method: 'DELETE',
        url: `${getApiBaseUrl()}/api/userDataStore/${MAPS_APP_NAMESPACE}/PINNED_LAYER_SOURCES`,
        failOnStatusCode: false,
    })

const interceptPinRequests = () => {
    cy.intercept(
        'GET',
        `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
        (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
    ).as('getManagedList')
    cy.intercept('GET', PINS_ROUTE).as('getPins')
    cy.intercept('POST', PINS_ROUTE).as('createPins')
    cy.intercept('PUT', PINS_ROUTE).as('updatePins')
}

const openPopover = () => {
    cy.visit('/')
    cy.wait('@getManagedList', EXTENDED_TIMEOUT)
    // Pin changes are ignored until the pins are loaded
    cy.wait('@getPins', EXTENDED_TIMEOUT)
    cy.getByDataTest('add-layer-button').click()
}

const tiles = () => cy.getByDataTest('addlayerlist', EXTENDED_TIMEOUT)
const rows = () => cy.getByDataTest('addlayersourcelist', EXTENDED_TIMEOUT)

const tilesShouldBe = (labels) =>
    tiles()
        .find('[data-test^="addlayeritem-"]')
        .should(($tiles) => {
            expect([...$tiles].map((tile) => tile.dataset.test)).to.deep.equal(
                labels.map((label) => `addlayeritem-${label}`)
            )
        })

Cypress.Commands.add('waitForLayerContainers', (n) => {
    cy.getByDataTest('addlayerpopover', EXTENDED_TIMEOUT)
        .find('[data-test^="addlayeritem-"]')
        .should('have.length', n)
})

describe('Manage Layer Sources', () => {
    // Parallel runs share the user: their pins stay on the server only where a test says so
    let usesServerPins

    beforeEach(() => {
        usesServerPins = false
        cy.intercept('GET', PINS_ROUTE, (req) => {
            if (!usesServerPins) {
                req.reply({ statusCode: 404, body: { httpStatusCode: 404 } })
            }
        })
        cy.intercept({ method: /POST|PUT/, url: PINS_ROUTE }, (req) => {
            if (!usesServerPins) {
                req.reply({ statusCode: 200, body: {} })
            }
        })
    })

    it('admin authority is already available for current user', () => {
        cy.request({
            method: 'GET',
            url: `${getApiBaseUrl()}/api/me/authorization/${MAPS_ADMIN_AUTHORITY_ID}`,
            headers: {
                'Content-Type': 'text/plain',
            },
        }).then((response) => {
            expect(response.status).to.eq(200)
            expect(response.body).to.eq(true)
        })
    })

    it('w/ admin authority: check add layer popover and managelayersources modal behavior and content', () => {
        // Make sure authority request response is not comming from cache
        cy.intercept(
            'GET',
            `**/me?fields=${encodeURIComponent(
                'id,username,displayName~rename(name),authorities,organisationUnits[id,children[id,children[id]]],settings[keyAnalysisDisplayProperty,keyUiLocale]'
            )}`,
            (request) => {
                delete request.headers['if-none-match']
            }
        ).as('getAuthorization')

        // Visit page
        cy.visit('/')

        // Opening add layer popover and checking content
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('addlayerpopover').should('be.visible')
        cy.getByDataTest('managelayersources-button').should('be.visible')
        cy.getByDataTest('managelayersources-button').contains('Manage')

        // Opening manage layers modal and checking content
        cy.getByDataTest('managelayersources-button').click()
        cy.getByDataTest('managelayersourcesmodal').should('be.visible')
        cy.getByDataTest('managelayersourcesmodal-title').should('be.visible')
        cy.getByDataTest('managelayersourcesmodal-content').should('be.visible')
        cy.getByDataTest('layersource-checkbox')
            .its('length')
            .should('be.gte', 1)
        cy.getByDataTest('managelayersourcesmodal-actions').should('be.visible')
        cy.getByDataTest('managelayersourcesmodal-button')
            .contains('Close')
            .should('be.visible')

        // Closing manage layers modal
        cy.getByDataTest('managelayersourcesmodal-button').click()
        cy.getByDataTest('managelayersourcesmodal').should('not.exist')
        cy.getByDataTest('addlayerpopover').should('be.visible')
    })

    it('searches the layers listed below the layer types by name and description', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
        ).as('getManagedList')

        cy.visit('/')
        cy.wait('@getManagedList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('addlayersourcelist', EXTENDED_TIMEOUT)
            .find('[data-test="addlayeritem-elevation"]')
            .should('be.visible')

        cy.getByDataTest('addlayersearch')
            .find('input')
            .type('outlines of buildings')
        cy.getByDataTest('addlayersourcelist')
            .find('[data-test^="addlayeritem-"]')
            .should('have.length', 1)
            .and('have.attr', 'data-test', 'addlayeritem-building_footprints')
        cy.getByDataTest('addlayeritem-thematic').should('be.visible')

        cy.getByDataTest('addlayersearch').find('input').clear()
        cy.getByDataTest('addlayersearch').find('input').type('no such layer')
        cy.getByDataTest('addlayersourcelist').contains(
            'No layers match the search'
        )
    })

    it('sorts the layers listed below the tiles by name, until the app reloads', () => {
        const rowNames = (order) =>
            rows()
                .find('[data-test^="addlayeritem-"]')
                .should(($rows) => {
                    const names = [...$rows].map((row) =>
                        row.dataset.test.replace('addlayeritem-', '')
                    )
                    const sorted = [...names].sort((a, b) =>
                        a.localeCompare(b, undefined, { numeric: true })
                    )
                    expect(names).to.deep.equal(
                        order === 'desc' ? sorted.reverse() : sorted
                    )
                })
        const sortBy = (label) => {
            cy.getByDataTest('addlayersort').click()
            cy.getByDataTest('dhis2-uicore-singleselectoption')
                .contains(label)
                .click()
        }

        interceptPinRequests()
        openPopover()
        rows().find('[data-test="addlayeritem-elevation"]').should('be.visible')

        sortBy('Name Z to A')
        rowNames('desc')
        sortBy('Name A to Z')
        rowNames('asc')

        // Escape closes the open menu only
        cy.getByDataTest('addlayersort').click()
        cy.getByDataTest('dhis2-uicore-singleselectoption').should('exist')
        cy.realPress('Escape')
        cy.getByDataTest('dhis2-uicore-singleselectoption').should('not.exist')
        cy.getByDataTest('addlayerpopover').should('be.visible')

        // The choice stays when the popover opens again
        cy.realPress('Escape')
        cy.getByDataTest('addlayerpopover').should('not.exist')
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('addlayersort').should('contain', 'Name A to Z')
        rowNames('asc')
    })

    it('shows the details of a layer next to the list and adds the layer from there', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
        ).as('getManagedList')

        cy.visit('/')
        cy.wait('@getManagedList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('addlayeritem-elevation', EXTENDED_TIMEOUT)
            .find('[data-test="addlayersource-info"]')
            .click()
        cy.getByDataTest('addlayersource-details')
            .should('contain', 'Earth Engine')
            .and('contain', 'Spatial resolution')
            .and('contain', '~30 meters')

        cy.getByDataTest('addlayeritem-thematic').realHover()
        cy.getByDataTest('addlayeritem-thematic')
            .find('[data-test="addlayersource-info"]')
            .click()
        cy.getByDataTest('addlayersource-details')
            .find('img')
            .should('have.attr', 'src', 'images/thematic-details.png')

        cy.getByDataTest('addlayeritem-labels_overlay')
            .find('[data-test="addlayersource-info"]')
            .click()
        cy.getByDataTest('addlayersource-details')
            .should('contain', 'External')
            .and('contain', 'Service')
            .and('contain', 'XYZ')
        cy.focused()
            .should('have.attr', 'aria-label', 'Close')
            .closest('[data-test="addlayersource-details"]')
            .should('exist')

        cy.getByDataTest('addlayersourcelist').scrollTo('bottom', {
            ensureScrollable: false,
        })
        cy.getByDataTest('addlayersource-details').should('contain', 'External')

        cy.get('body').type('{esc}')
        cy.getByDataTest('addlayersource-details').should('not.exist')
        cy.getByDataTest('addlayerpopover').should('be.visible')
        cy.focused()
            .should('have.attr', 'data-test', 'addlayersource-info')
            .closest('[data-test="addlayeritem-labels_overlay"]')
            .should('exist')

        cy.getByDataTest('addlayeritem-elevation')
            .find('[data-test="addlayersource-info"]')
            .click()
        cy.getByDataTest('addlayersource-details-add').click()
        cy.getByDataTest('layeredit', EXTENDED_TIMEOUT)
            .contains('elevation', { matchCase: false })
            .should('be.visible')
    })

    describe('pins', () => {
        const pinElevation = () =>
            rows()
                .find('[data-test="addlayeritem-elevation"]')
                .find('[data-test="addlayersource-pin"]')
                .click()

        beforeEach(interceptPinRequests)

        it('pins and unpins layers, keeping focus on the moved layer', () => {
            openPopover()
            tiles()
                .find('[data-test^="addlayeritem-"]')
                .should('have.length', 5)

            pinElevation()
            cy.wait('@createPins')
            tiles().find('[data-test="addlayeritem-elevation"]').should('exist')
            rows()
                .find('[data-test="addlayeritem-elevation"]')
                .should('not.exist')
            cy.focused()
                .should('have.attr', 'data-test', 'addlayersource-unpin')
                .closest('[data-test="addlayeritem-elevation"]')
                .should('exist')

            tiles()
                .find('[data-test="addlayeritem-elevation"]')
                .find('[data-test="addlayersource-info"]')
                .click({ force: true })
            cy.getByDataTest('addlayersource-details').should(
                'contain',
                'Spatial resolution'
            )
            cy.get('body').type('{esc}')

            tiles()
                .find('[data-test="addlayeritem-events"]')
                .find('[data-test="addlayersource-unpin"]')
                .click({ force: true })
            cy.wait('@updatePins')
            rows().find('[data-test="addlayeritem-events"]').should('exist')
            cy.focused()
                .should('have.attr', 'data-test', 'addlayersource-pin')
                .closest('[data-test="addlayeritem-events"]')
                .should('exist')
        })

        it('keeps the pins after a reload', () => {
            usesServerPins = true
            resetPins()

            openPopover()
            pinElevation()
            cy.wait('@createPins')

            openPopover()
            tiles()
                .find('[data-test^="addlayeritem-"]')
                .should('have.length', 6)
                .last()
                .should('have.attr', 'data-test', 'addlayeritem-elevation')

            resetPins()
        })
    })

    it('reorders pinned layers by dragging, without adding them, and saves the order', () => {
        const layerTypes = [
            'thematic',
            'events',
            'tracked_entities',
            'facilities',
            'org_units',
        ]
        // The sortable element wraps the tile
        const sortable = (label) =>
            tiles().find(`[data-test="addlayeritem-${label}"]`).parent()
        const tileButton = (label) =>
            tiles().find(
                `[data-test="addlayeritem-${label}"] [data-test="addlayersource-select"]`
            )

        interceptPinRequests()
        openPopover()
        tilesShouldBe(layerTypes)

        // The details stay open while their tile moves
        tiles()
            .find('[data-test="addlayeritem-thematic"]')
            .find('[data-test="addlayersource-info"]')
            .click({ force: true })
        cy.getByDataTest('addlayersource-details').should('be.visible')

        // Keyboard: pick up (Space), move right, drop (Space)
        tileButton('thematic').focus()
        cy.realPress('Space')
        cy.realPress('ArrowRight')
        cy.realPress('Space')
        cy.wait('@createPins')
        cy.getByDataTest('addlayersource-details').should('be.visible')
        // So the Escape presses below can only close the popover
        cy.get(
            '[data-test="addlayersource-details"] button[aria-label="Close"]'
        ).click()
        cy.getByDataTest('addlayersource-details').should('not.exist')
        tilesShouldBe([
            'events',
            'thematic',
            'tracked_entities',
            'facilities',
            'org_units',
        ])
        cy.getByDataTest('layeredit').should('not.exist')

        // Escape cancels a keyboard move and keeps the popover open
        tileButton('events').focus()
        cy.realPress('Space')
        cy.realPress('ArrowRight')
        cy.realPress('Escape')
        cy.getByDataTest('addlayerpopover').should('be.visible')
        tilesShouldBe([
            'events',
            'thematic',
            'tracked_entities',
            'facilities',
            'org_units',
        ])

        // Escape cancels a mouse move and keeps the popover open
        sortable('facilities').realMouseDown({ position: 'center' })
        sortable('facilities').realMouseMove(-70, 0, { position: 'center' })
        cy.realPress('Escape')
        sortable('facilities').realMouseUp({ position: 'center' })
        cy.getByDataTest('addlayerpopover').should('be.visible')
        cy.getByDataTest('layeredit').should('not.exist')
        tilesShouldBe([
            'events',
            'thematic',
            'tracked_entities',
            'facilities',
            'org_units',
        ])

        // Mouse: drop Org units on Facilities
        sortable('org_units').realMouseDown({ position: 'center' })
        sortable('org_units').realMouseMove(-70, 0, { position: 'center' })
        sortable('org_units').realMouseMove(-136, 0, { position: 'center' })
        sortable('org_units').realMouseUp({ position: 'center' })
        cy.wait('@updatePins')
            .its('request.body')
            .should('deep.equal', [
                'event',
                'thematic',
                'trackedEntity',
                'orgUnit',
                'facility',
            ])
        tilesShouldBe([
            'events',
            'thematic',
            'tracked_entities',
            'org_units',
            'facilities',
        ])
        cy.getByDataTest('layeredit').should('not.exist')
        cy.getByDataTest('addlayerpopover').should('be.visible')

        // A dragged tile shows above the tiles it passes over
        sortable('events').realMouseDown({ position: 'center' })
        sortable('events').realMouseMove(70, 0, { position: 'center' })
        sortable('events').realMouseMove(10, 0, { position: 'center' })
        sortable('events').should(($tile) => {
            const { left, right, top } = $tile[0].getBoundingClientRect()
            ;[left + 10, right - 10].forEach((x) => {
                const tileUnder = $tile[0].ownerDocument
                    .elementFromPoint(x, top + 60)
                    .closest('[data-test^="addlayeritem-"]')
                expect(tileUnder.dataset.test).to.equal('addlayeritem-events')
            })
        })
        sortable('events').realMouseMove(0, 0, { position: 'center' })
        sortable('events').realMouseUp({ position: 'center' })

        // A tile dragged below the others stays within the tiles
        tiles().then(($list) => {
            const { scrollHeight } = $list[0]
            sortable('events').realMouseDown({ position: 'center' })
            sortable('events').realMouseMove(0, 40, { position: 'center' })
            sortable('events').realMouseMove(0, 300, { position: 'center' })
            tiles().should(($tiles) =>
                expect($tiles[0].scrollHeight).to.equal(scrollHeight)
            )
            sortable('events').realMouseMove(0, 0, { position: 'center' })
            sortable('events').realMouseUp({ position: 'center' })
        })

        // Enter on a tile's button presses it rather than picking up the tile
        tiles()
            .find('[data-test="addlayeritem-facilities"]')
            .find('[data-test="addlayersource-unpin"]')
            .focus()
        cy.realPress('Enter')
        cy.wait('@updatePins')
        rows().find('[data-test="addlayeritem-facilities"]').should('exist')

        // Enter on a tile adds its layer
        tileButton('thematic').focus()
        cy.realPress('Enter')
        cy.getByDataTest('layeredit', EXTENDED_TIMEOUT).should('be.visible')
    })

    it('w/ admin authority: add and remove layers', () => {
        Cypress.Commands.add('waitForCheckbox', (index, assertion) => {
            cy.getByDataTest('layersource-checkbox', EXTENDED_TIMEOUT)
                .eq(index)
                .find('input')
                .should(assertion)
        })

        let managedList = [...LAYER_SOURCES_DEFAULT_MANAGED_LIST]
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(managedList)
        ).as('getManagedList')

        cy.intercept(
            'PUT',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => {
                managedList = req.body
                req.reply({
                    statusCode: 200,
                    body: {
                        httpStatus: 'OK',
                        httpStatusCode: 200,
                        status: 'OK',
                        message: "Key updated: 'MANAGED_LAYER_SOURCES'",
                    },
                })
            }
        ).as('putManagedList')

        // Visit page
        cy.visit('/')

        cy.wait('@getManagedList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()

        cy.log('remove one layer')
        cy.getByDataTest('managelayersources-button').click()
        cy.waitForCheckbox(0, 'be.checked')
        cy.getByDataTest('layersource-checkbox').eq(0).click()
        cy.getByDataTest('managelayersourcesmodal-button').click()

        cy.wait('@putManagedList', EXTENDED_TIMEOUT)
        cy.log('check there is n-1 layers available')
        const n1 = LAYER_SOURCES_DEFAULT_ALL - 1
        cy.waitForLayerContainers(n1).then((elements) => {
            cy.wrap(elements.length).should('equal', n1)
        })

        cy.log('verify the checkbox of the first layer is not checked')
        cy.getByDataTest('managelayersources-button').click()
        cy.waitForCheckbox(0, 'not.be.checked')

        cy.log('remove one more layer')
        cy.waitForCheckbox(1, 'be.checked')
        cy.getByDataTest('layersource-checkbox').eq(1).click()
        cy.getByDataTest('managelayersourcesmodal-button').click()

        cy.wait('@putManagedList', EXTENDED_TIMEOUT)
        cy.log('check there is n-2 layers available')
        const n2 = LAYER_SOURCES_DEFAULT_ALL - 2
        cy.waitForLayerContainers(n2).then((elements) => {
            cy.wrap(elements.length).should('equal', n2)
        })

        cy.log('verify the checkbox of the second layer is not checked')
        cy.getByDataTest('managelayersources-button').click()
        cy.waitForCheckbox(1, 'not.be.checked')

        cy.log('add one layer')
        cy.waitForCheckbox(0, 'not.be.checked')
        cy.getByDataTest('layersource-checkbox').eq(0).click()
        cy.getByDataTest('managelayersourcesmodal-button').click()

        cy.wait('@putManagedList', EXTENDED_TIMEOUT)
        cy.log('check there is n-1 layers available')
        const n3 = LAYER_SOURCES_DEFAULT_ALL - 1
        cy.waitForLayerContainers(n3).then((elements) => {
            cy.wrap(elements.length).should('equal', n3)
        })

        cy.log('verify the checkbox of the first layer is checked')
        cy.getByDataTest('managelayersources-button').click()
        cy.waitForCheckbox(0, 'be.checked')
        cy.getByDataTest('managelayersourcesmodal-button').click()
    })

    it('w/o admin authority: check managelayersources button is hidden', () => {
        // Remove admin authority
        cy.intercept(
            'GET',
            `**/me?fields=${encodeURIComponent(
                'id,username,displayName~rename(name),authorities,organisationUnits[id,children[id,children[id]]],settings[keyAnalysisDisplayProperty,keyUiLocale]'
            )}`,
            (request) => {
                delete request.headers['if-none-match']
                request.continue((response) => {
                    if (response.body.authorities) {
                        response.body.authorities = ['M_dhis-web-mapping']
                    }
                })
            }
        ).as('getAuthorization')

        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST.slice(0, -1))
        ).as('getManagedListTrimmed')

        // Visit page
        cy.visit('/')

        cy.wait('@getAuthorization', EXTENDED_TIMEOUT).then((interception) => {
            cy.log(interception.response.body.authorities)
            expect(interception.response.body.authorities).to.deep.equal([
                'M_dhis-web-mapping',
            ])

            // Checks that settings are persisted
            cy.getByDataTest('add-layer-button').click()
            const n4 = LAYER_SOURCES_DEFAULT_ALL - 1
            cy.waitForLayerContainers(n4).then((elements) => {
                cy.wrap(elements.length).should('equal', n4)
            })

            // Checks that manage layers modal is not accessible
            cy.getByDataTest('managelayers-button').should('not.exist')
        })
    })

    it('at start, if dataStore = [], app initializes namespace', () => {
        // Mock empty dataStore
        cy.intercept('GET', '**/dataStore', (request) => {
            delete request.headers['if-none-match']
            request.continue((response) => {
                response.send([])
            })
        }).as('getDataStoreEmpty')

        // Checks app sends namespace initialization request
        cy.intercept(
            'POST',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (request) => {
                expect(request.body)
                    .to.be.an('array')
                    .that.has.lengthOf(LAYER_SOURCES_DEFAULT_MANAGED)
                // Mock response (request is not actually sent)
                request.reply({
                    statusCode: 200,
                })
            }
        ).as('postNamespaceDefault')

        // Visit page
        cy.visit('/')

        cy.wait('@getDataStoreEmpty', EXTENDED_TIMEOUT).then(() => {
            cy.wait('@postNamespaceDefault', EXTENDED_TIMEOUT).then(() => {
                // Verify default layer sources are available
                cy.getByDataTest('add-layer-button').click()
                const n0 = LAYER_SOURCES_DEFAULT_ALL
                cy.waitForLayerContainers(n0).then((elements) => {
                    cy.wrap(elements.length).should('equal', n0)
                })
            })
        })
    })

    it('at start, if namespace = {}, app re-initializes namespace', () => {
        // Mock object namespace
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (request) => {
                delete request.headers['if-none-match']
                request.continue((response) => {
                    response.send({ invalid: 'fromat' })
                })
            }
        ).as('getNamespaceObject')

        // Checks app sends namespace re-initialization request
        cy.intercept(
            'PUT',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (request) => {
                expect(request.body)
                    .to.be.an('array')
                    .that.has.lengthOf(LAYER_SOURCES_DEFAULT_MANAGED)
                // Mock response (request is not actually sent)
                request.reply({
                    statusCode: 200,
                })
            }
        ).as('putNamespaceDefault')

        // Visit page
        cy.visit('/')

        cy.wait('@getNamespaceObject', EXTENDED_TIMEOUT).then(() => {
            cy.wait('@putNamespaceDefault', EXTENDED_TIMEOUT).then(() => {
                // Verify default layer sources are available
                cy.getByDataTest('add-layer-button').click()
                const n0 = LAYER_SOURCES_DEFAULT_ALL
                cy.waitForLayerContainers(n0).then((elements) => {
                    cy.wrap(elements.length).should('equal', n0)
                })
            })
        })
    })

    it('at start, if "invalid_source_id" in namespace, app ignores id', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) =>
                req.reply([
                    ...LAYER_SOURCES_DEFAULT_MANAGED_LIST,
                    'invalid_source_id',
                ])
        ).as('getNamespaceArray')

        // Visit page
        cy.visit('/')

        cy.wait('@getNamespaceArray', EXTENDED_TIMEOUT).then(() => {
            // Verify default layer sources are available
            cy.getByDataTest('add-layer-button').click()
            const n0 = LAYER_SOURCES_DEFAULT_ALL
            cy.waitForLayerContainers(n0).then((elements) => {
                cy.wrap(elements.length).should('equal', n0)
            })
        })
    })
})
