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
})
