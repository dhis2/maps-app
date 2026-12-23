import { EXTENDED_TIMEOUT } from '../support/util.js'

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

describe('Add layer popover', () => {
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
})
