import * as types from '../constants/actionTypes.js'

// null until loaded
const pinnedLayerSourcesReducer = (state = null, action) =>
    action.type === types.PINNED_LAYER_SOURCES_SET ? action.payload : state

export default pinnedLayerSourcesReducer
