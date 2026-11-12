import * as types from '../../constants/actionTypes.js'
import dataTable from '../dataTable.js'

const CLOSED = { openIds: [], activeLayerId: null, isPanelVisible: false }

const showing = (activeLayerId, openIds = [activeLayerId]) => ({
    openIds,
    activeLayerId,
    isPanelVisible: true,
})

const toggle = (state, id) =>
    dataTable(state, { type: types.DATA_TABLE_TOGGLE, id })

describe('dataTable reducer', () => {
    it('starts with no table open', () => {
        expect(dataTable(undefined, {})).toEqual(CLOSED)
    })

    it.each([
        types.MAP_NEW,
        types.MAP_SET,
        types.DOWNLOAD_MODE_CLOSE,
        types.DOWNLOAD_MODE_OPEN,
    ])('closes every table on %s', (type) => {
        expect(dataTable(showing('layer1'), { type })).toEqual(CLOSED)
    })

    it('shows the table of a layer', () => {
        expect(toggle(CLOSED, 'layer1')).toEqual(showing('layer1'))
    })

    it('keeps the other tables open when it shows another one', () => {
        expect(toggle(showing('layer1'), 'layer2')).toEqual(
            showing('layer2', ['layer1', 'layer2'])
        )
    })

    it('hides the table on screen, and the panel with the last one', () => {
        const state = showing('layer2', ['layer1', 'layer2'])
        expect(toggle(state, 'layer2')).toEqual({
            ...state,
            openIds: ['layer1'],
        })
        expect(toggle(showing('layer1'), 'layer1')).toMatchObject({
            openIds: [],
            isPanelVisible: false,
        })
    })

    it('shows an open table that is not on screen instead of hiding it', () => {
        expect(
            toggle(showing('layer2', ['layer1', 'layer2']), 'layer1')
        ).toEqual(showing('layer1', ['layer1', 'layer2']))
    })

    it('closing the panel keeps the tables, so it reopens on them', () => {
        const state = showing('layer2', ['layer1', 'layer2'])
        const closed = dataTable(state, { type: types.DATA_TABLE_CLOSE })

        expect(closed).toEqual({ ...state, isPanelVisible: false })
        expect(toggle(closed, 'layer2')).toEqual(state)
    })

    it('switches to the table of the layer chosen in the dropdown', () => {
        expect(
            dataTable(showing('layer1'), {
                type: types.DATA_TABLE_ACTIVE_LAYER_SET,
                id: 'layer2',
            })
        ).toEqual(showing('layer2', ['layer1', 'layer2']))
    })

    it('closes the table of a removed layer', () => {
        expect(
            dataTable(showing('layer2', ['layer1', 'layer2']), {
                type: types.LAYER_REMOVE,
                id: 'layer1',
            })
        ).toEqual(showing('layer2'))
    })
})
