import * as types from '../constants/actionTypes.js'

const externalLayerDetailsReducer = (state = {}, action) =>
    action.type === types.EXTERNAL_LAYER_DETAILS_SET ? action.payload : state

export default externalLayerDetailsReducer
