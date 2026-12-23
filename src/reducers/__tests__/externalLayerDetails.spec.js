import * as types from '../../constants/actionTypes.js'
import externalLayerDetails from '../externalLayerDetails.js'

describe('externalLayerDetails reducer', () => {
    it('returns an empty object by default', () => {
        expect(externalLayerDetails(undefined, {})).toEqual({})
    })

    it('sets the details by external layer id', () => {
        const payload = { flood: { description: 'Flooded areas' } }

        expect(
            externalLayerDetails(
                {},
                { type: types.EXTERNAL_LAYER_DETAILS_SET, payload }
            )
        ).toBe(payload)
    })
})
