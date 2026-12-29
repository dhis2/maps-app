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

const earthEngineCheckboxes = () =>
    cy
        .getByDataTest(
            'managelayersources-section-earthEngine',
            EXTENDED_TIMEOUT
        )
        .find('[data-test="layersource-checkbox"]')

Cypress.Commands.add('waitForLayerContainers', (n) => {
    cy.getByDataTest('addlayerpopover', EXTENDED_TIMEOUT)
        .find('[data-test^="addlayeritem-"]')
        .should('have.length', n)
})

describe('Manage Layer Sources', () => {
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

    it('w/ admin authority: add and remove layers', () => {
        Cypress.Commands.add('waitForCheckbox', (index, assertion) => {
            earthEngineCheckboxes().eq(index).find('input').should(assertion)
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
        earthEngineCheckboxes().eq(0).click()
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
        earthEngineCheckboxes().eq(1).click()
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
        earthEngineCheckboxes().eq(0).click()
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

    it('w/ admin authority: keeps both changes when the second is made before the first is saved', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
        ).as('getManagedList')
        const savedLists = []
        cy.intercept(
            'PUT',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => {
                savedLists.push(req.body)
                req.reply({
                    statusCode: 200,
                    body: { httpStatus: 'OK', httpStatusCode: 200 },
                    delay: 1000,
                })
            }
        ).as('putManagedList')

        cy.visit('/')
        cy.wait('@getManagedList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('managelayersources-button').click()

        earthEngineCheckboxes().eq(0).find('input').should('be.checked')
        earthEngineCheckboxes().eq(0).click()
        earthEngineCheckboxes().eq(1).click()
        earthEngineCheckboxes().eq(1).find('input').should('not.be.checked')

        // The list is also written once at load, for the renamed WorldPop ids
        cy.wrap(null, EXTENDED_TIMEOUT).should(() => {
            expect(savedLists.at(-1)).to.have.length(
                LAYER_SOURCES_DEFAULT_MANAGED_LIST.length - 2
            )
        })
    })

    it('w/ admin authority: turns off layer types and external layers for all users, until turned on again', () => {
        // The list applies to the whole instance: answered here, never written
        let disabledList
        const disabledRoute = `**/dataStore/${MAPS_APP_NAMESPACE}/DISABLED_LAYER_SOURCES`
        cy.intercept('GET', disabledRoute, (req) =>
            disabledList
                ? req.reply(disabledList)
                : req.reply({ statusCode: 404, body: { httpStatusCode: 404 } })
        ).as('getDisabledList')
        cy.intercept({ method: /POST|PUT/, url: disabledRoute }, (req) => {
            disabledList = req.body
            req.reply({ statusCode: 200, body: {} })
        }).as('saveDisabledList')
        cy.intercept(
            'GET',
            `**/userDataStore/${MAPS_APP_NAMESPACE}/PINNED_LAYER_SOURCES`,
            (req) =>
                req.reply({ statusCode: 404, body: { httpStatusCode: 404 } })
        )

        const toggleInDialog = (origin, name) =>
            cy
                .getByDataTest(`managelayersources-section-${origin}`)
                .contains('[data-test^="addlayeritem-"]', name)
                .find('[data-test="layersource-checkbox"]')
                .click()
        const popoverItem = (dataTest) =>
            cy
                .getByDataTest('addlayerpopover')
                .find(`[data-test="${dataTest}"]`)

        cy.visit('/')
        cy.wait('@getDisabledList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        popoverItem('addlayeritem-events').should('exist')
        popoverItem('addlayeritem-labels_overlay').should('exist')

        cy.getByDataTest('managelayersources-button').click()
        toggleInDialog('dhis2', 'Events')
        cy.wait('@saveDisabledList')
        toggleInDialog('external', 'Labels overlay')
        cy.wait('@saveDisabledList').then(() => {
            expect(disabledList).to.have.length(2).and.include('event')
        })
        cy.getByDataTest('managelayersourcesmodal-button').click()
        popoverItem('addlayeritem-events').should('not.exist')
        popoverItem('addlayeritem-labels_overlay').should('not.exist')

        cy.visit('/')
        cy.wait('@getDisabledList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        popoverItem('addlayeritem-thematic').should('exist')
        popoverItem('addlayeritem-events').should('not.exist')
        popoverItem('addlayeritem-labels_overlay').should('not.exist')

        cy.getByDataTest('managelayersources-button').click()
        toggleInDialog('dhis2', 'Events')
        toggleInDialog('external', 'Labels overlay')
        cy.getByDataTest('managelayersourcesmodal-button').click()
        popoverItem('addlayeritem-events').should('exist')
        popoverItem('addlayeritem-labels_overlay').should('exist')
        cy.wrap(null).should(() => expect(disabledList).to.deep.equal([]))
    })

    it('w/ admin authority: searches the layers of the dialog and shows them by type and status', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/DISABLED_LAYER_SOURCES`,
            (req) => req.reply(['event'])
        ).as('getDisabledList')
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (req) => req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
        )
        cy.intercept(
            {
                method: /POST|PUT/,
                url: `**/dataStore/${MAPS_APP_NAMESPACE}/**`,
            },
            { statusCode: 200, body: {} }
        )

        const choose = (select, label) => {
            cy.getByDataTest(`managelayersources-${select}`).click()
            cy.getByDataTest('dhis2-uicore-singleselectoption')
                .contains(label)
                .click()
        }
        const sectionsShouldBe = (origins) =>
            cy
                .getByDataTest('managelayersourcesmodal-content')
                .find('[data-test^="managelayersources-section-"]')
                .should(($sections) => {
                    expect(
                        [...$sections].map((section) =>
                            section.dataset.test.replace(
                                'managelayersources-section-',
                                ''
                            )
                        )
                    ).to.deep.equal(origins)
                })
        const search = () =>
            cy.getByDataTest('managelayersources-search').find('input')

        cy.visit('/')
        cy.wait('@getDisabledList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('managelayersources-button').click()
        sectionsShouldBe(['dhis2', 'earthEngine', 'external'])
        cy.getByDataTest('managelayersourcesmodal-content')
            .find('[data-test="layersource-checkbox"] input')
            .then(($inputs) => {
                // A half-ticked Earth Engine layer still shows in Add layer
                const checked = [...$inputs].filter(
                    (input) => input.checked || input.indeterminate
                )
                cy.getByDataTest('managelayersources-count').should(
                    'have.text',
                    `${checked.length} of ${$inputs.length} layers enabled`
                )
            })

        search().type('labels overlay')
        sectionsShouldBe(['external'])
        search().clear()

        choose('type', 'DHIS2')
        sectionsShouldBe(['dhis2'])
        choose('status', 'Disabled')
        cy.getByDataTest('managelayersources-section-dhis2')
            .find('[data-test^="addlayeritem-"]')
            .should('have.length', 1)
            .and('contain.text', 'Events')

        search().type('thematic')
        cy.getByDataTest('managelayersources-empty').should('be.visible')
        sectionsShouldBe([])
    })

    it('w/ admin authority: sorts the layers of the dialog by name in one list, each row saved to the list of its type', () => {
        // Both lists apply to the whole instance: answered here, never written
        let disabledList
        let managedList
        const managedRoute = `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`
        const disabledRoute = `**/dataStore/${MAPS_APP_NAMESPACE}/DISABLED_LAYER_SOURCES`
        cy.intercept('GET', disabledRoute, (req) => req.reply(['event'])).as(
            'getDisabledList'
        )
        cy.intercept('GET', managedRoute, (req) =>
            req.reply(LAYER_SOURCES_DEFAULT_MANAGED_LIST)
        )
        cy.intercept({ method: /POST|PUT/, url: disabledRoute }, (req) => {
            disabledList = req.body
            req.reply({ statusCode: 200, body: {} })
        })
        cy.intercept({ method: /POST|PUT/, url: managedRoute }, (req) => {
            managedList = req.body
            req.reply({ statusCode: 200, body: {} })
        })

        const content = () =>
            cy.getByDataTest('managelayersourcesmodal-content')
        const collator = new Intl.Collator(undefined, {
            numeric: true,
            sensitivity: 'base',
        })

        cy.visit('/')
        cy.wait('@getDisabledList', EXTENDED_TIMEOUT)
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('managelayersources-button').click()
        cy.getByDataTest('managelayersources-sort').click()
        cy.getByDataTest('dhis2-uicore-singleselectoption')
            .contains('Name Z to A')
            .click()

        content()
            .find('[data-test^="managelayersources-section-"]')
            .should('not.exist')
        content()
            .find('[data-test^="addlayeritem-"]')
            .should(($rows) => {
                // The name comes just before the type tag
                const names = [...$rows].map(
                    (row) =>
                        row.querySelector('[data-test="addlayersource-origin"]')
                            .previousElementSibling.textContent
                )
                expect(names).to.deep.equal(
                    [...names].sort(collator.compare).reverse()
                )
            })
        const toggleRow = (name) =>
            content()
                .contains('[data-test^="addlayeritem-"]', name)
                .find('[data-test="layersource-checkbox"]')
                .click()

        toggleRow('Events')
        cy.wrap(null).should(() => expect(disabledList).to.deep.equal([]))
        toggleRow('Elevation')
        cy.wrap(null).should(() =>
            expect(managedList)
                .to.have.length(LAYER_SOURCES_DEFAULT_MANAGED - 1)
                .and.not.include('USGS/SRTMGL1_003')
        )

        cy.getByDataTest('managelayersourcesmodal-button').click()
        cy.getByDataTest('managelayersources-button').click()
        content()
            .find('[data-test^="managelayersources-section-"]')
            .should('have.length', 3)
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

    it('at start, if the key is missing, app creates it with the default layers', () => {
        cy.intercept(
            'GET',
            `**/dataStore/${MAPS_APP_NAMESPACE}/${MAPS_APP_KEY_MANAGED_LAYER_SOURCES}`,
            (request) =>
                request.reply({
                    statusCode: 404,
                    body: { httpStatusCode: 404 },
                })
        ).as('getDataStoreEmpty')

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
