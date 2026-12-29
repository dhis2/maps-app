import * as types from '../constants/actionTypes.js'

// null until loaded
const disabledLayerSourcesReducer = (state = null, action) =>
    action.type === types.DISABLED_LAYER_SOURCES_SET ? action.payload : state

export default disabledLayerSourcesReducer
