import * as types from '../../constants/actionTypes.js'
import dataTable from '../dataTable.js'

const CLOSED = { activeLayerId: null, isPanelVisible: false }

const showing = (activeLayerId) => ({ activeLayerId, isPanelVisible: true })

const toggle = (state, id) =>
    dataTable(state, { type: types.DATA_TABLE_TOGGLE, id })

describe('dataTable reducer', () => {
    it('starts with no table shown', () => {
        expect(dataTable(undefined, {})).toEqual(CLOSED)
    })

    it.each([
        types.MAP_NEW,
        types.MAP_SET,
        types.DOWNLOAD_MODE_CLOSE,
        types.DOWNLOAD_MODE_OPEN,
    ])('closes the table on %s', (type) => {
        expect(dataTable(showing('layer1'), { type })).toEqual(CLOSED)
    })

    it('shows the table of a layer', () => {
        expect(toggle(CLOSED, 'layer1')).toEqual(showing('layer1'))
    })

    it('shows the table of another layer in place of the one on screen', () => {
        expect(toggle(showing('layer1'), 'layer2')).toEqual(showing('layer2'))
    })

    it('hides the panel when the table on screen is toggled, and reopens on that table', () => {
        const hidden = toggle(showing('layer1'), 'layer1')

        expect(hidden).toEqual({
            activeLayerId: 'layer1',
            isPanelVisible: false,
        })
        expect(toggle(hidden, 'layer1')).toEqual(showing('layer1'))
    })

    it('closing the panel keeps its table, so it reopens on it', () => {
        expect(
            dataTable(showing('layer1'), { type: types.DATA_TABLE_CLOSE })
        ).toEqual({ activeLayerId: 'layer1', isPanelVisible: false })
    })

    it('switches to the table of the layer chosen in the dropdown', () => {
        expect(
            dataTable(showing('layer1'), {
                type: types.DATA_TABLE_ACTIVE_LAYER_SET,
                id: 'layer2',
            })
        ).toEqual(showing('layer2'))
    })

    it('closes the panel when the layer of the table on screen is removed', () => {
        expect(
            dataTable(showing('layer1'), {
                type: types.LAYER_REMOVE,
                id: 'layer1',
            })
        ).toEqual(CLOSED)
    })

    it('keeps the table on screen when another layer is removed', () => {
        const state = showing('layer1')
        expect(
            dataTable(state, { type: types.LAYER_REMOVE, id: 'layer2' })
        ).toBe(state)
    })
})
