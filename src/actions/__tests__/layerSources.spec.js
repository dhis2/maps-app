import * as types from '../../constants/actionTypes.js'
import { setManagedLayerSources } from '../layerSources.js'

describe('setManagedLayerSources', () => {
    it('creates a MANAGED_LAYER_SOURCES_SET action', () => {
        const managed = { ids: ['src1'], savedIds: ['src1'], stored: true }

        expect(setManagedLayerSources(managed)).toEqual({
            type: types.MANAGED_LAYER_SOURCES_SET,
            payload: managed,
        })
    })
})
