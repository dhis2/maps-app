import * as types from '../constants/actionTypes.js'

const externalLayerDetailsReducer = (state = {}, action) => {
    switch (action.type) {
        case types.EXTERNAL_LAYER_DETAILS_SET:
            return action.payload

        default:
            return state
    }
}

export default externalLayerDetailsReducer
