import { ThematicLayer } from '../elements/thematic_layer.js'
import { EXTENDED_TIMEOUT } from '../support/util.js'

const map = {
    id: 'eDlFx0jTtV9',
    cardTitle: 'ANC LLITN coverage',
}

const alt = {
    group: 'HIV',
    name: 'VCCT post-test counselling rate',
}

describe('keyboard navigation', () => {
    it('tab', () => {
        cy.visit('/')

        // StartEndDate
        cy.getByDataTest('add-layer-button', EXTENDED_TIMEOUT).click()

        cy.getByDataTest('addlayeritem-thematic').click()
        cy.getByDataTest('layeredit').should('be.visible')

        cy.getByDataTest('dhis2-uicore-tabbar-tabs')
            .find('button')
            .contains('Period')
            .click()
        cy.contains('Define start - end dates').click()
        cy.getByDataTest('calendar-clear-button').eq(0).click()
        cy.getByDataTest('calendar').should('not.exist')
        cy.getByDataTest('start-date-input-content').eq(0).click()
        cy.getByDataTest('calendar').should('be.visible')
        cy.getByDataTest('start-date-input-content')
            .eq(0)
            .find('input')
            .type('123', { force: true })
        cy.press(Cypress.Keyboard.Keys.TAB)
        cy.getByDataTest('calendar').should('not.exist')
        cy.press(Cypress.Keyboard.Keys.TAB)
        cy.getByDataTest('calendar').should('be.visible')
        cy.press(Cypress.Keyboard.Keys.TAB)
        cy.getByDataTest('calendar').should('not.exist')
    })

    it('esc', () => {
        cy.visit(`/#/${map.id}`)
        cy.get('canvas', EXTENDED_TIMEOUT).should('be.visible')

        // Layer popover
        cy.getByDataTest('add-layer-button')
            .should('have.attr', 'aria-expanded', 'false')
            .click()
        cy.getByDataTest('addlayerpopover').should('be.visible')
        cy.getByDataTest('add-layer-button').should(
            'have.attr',
            'aria-expanded',
            'true'
        )
        cy.get('[role="dialog"][aria-label="Add layer"]').should('be.visible')
        cy.focused().should('have.attr', 'aria-label', 'Search layers')
        cy.realPress('Escape')
        cy.getByDataTest('addlayerpopover').should('not.exist')
        cy.getByDataTest('add-layer-button').should(
            'have.attr',
            'aria-expanded',
            'false'
        )
        cy.focused().should('have.attr', 'data-test', 'add-layer-button')

        // Manage layer sources modal
        cy.getByDataTest('add-layer-button').click()
        cy.getByDataTest('managelayersources-button').click()
        cy.getByDataTest('managelayersourcesmodal').should('be.visible')
        cy.realPress('Escape')
        cy.getByDataTest('managelayersourcesmodal').should('not.exist')
        cy.getByDataTest('addlayerpopover').should('be.visible')
        cy.realPress('Escape')
        cy.getByDataTest('addlayerpopover').should('not.exist')

        // Download mode
        cy.getByDataTest('dhis2-analytics-hovermenubar')
            .find('button')
            .contains('Download')
            .click()
        cy.getByDataTest('download-settings').should('be.visible')
        cy.realPress('Escape')
        cy.getByDataTest('download-settings').should('not.exist')

        // Layer edit
        cy.getByDataTest('layer-edit-button').click()
        cy.getByDataTest('layeredit').should('be.visible')
        const ThemLayer = new ThematicLayer()
        ThemLayer.selectItemType('Indicators')
            .selectIndicatorGroup(alt.group)
            .selectIndicator(alt.name)
        cy.realPress('Escape')
        cy.getByDataTest('layeredit').should('not.exist')
        cy.getByDataTest('layercard')
            .contains(map.cardTitle, { timeout: 50000 })
            .should('be.visible')

        // StartEndDate
        cy.getByDataTest('layer-edit-button').click()
        cy.getByDataTest('layeredit').should('be.visible')
    })
})
