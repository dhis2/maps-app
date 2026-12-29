import * as types from '../../constants/actionTypes.js'
import layerSources from '../layerSources.js'

describe('layerSources reducer', () => {
    it('is null until the managed layer sources are loaded', () => {
        expect(layerSources(undefined, {})).toBe(null)
    })

    it('sets the managed layer sources', () => {
        const payload = { ids: ['src1'], savedIds: ['src1'], stored: true }

        expect(
            layerSources(null, {
                type: types.MANAGED_LAYER_SOURCES_SET,
                payload,
            })
        ).toBe(payload)
    })

    it('returns the current state for unknown actions', () => {
        const state = { ids: ['src1'] }

        expect(layerSources(state, { type: 'UNKNOWN' })).toBe(state)
    })
})
