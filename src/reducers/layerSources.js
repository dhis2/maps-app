import * as types from '../constants/actionTypes.js'

// null until loaded
const layerSourcesReducer = (state = null, action) =>
    action.type === types.MANAGED_LAYER_SOURCES_SET ? action.payload : state

export default layerSourcesReducer
