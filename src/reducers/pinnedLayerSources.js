import * as types from '../constants/actionTypes.js'

// null until loaded
const pinnedLayerSourcesReducer = (state = null, action) => {
    switch (action.type) {
        case types.PINNED_LAYER_SOURCES_SET:
            return action.payload

        default:
            return state
    }
}

export default pinnedLayerSourcesReducer
