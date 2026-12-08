import * as types from '../constants/actionTypes.js'

// One table on screen; the panel reopens on it after being closed
const initialState = {
    activeLayerId: null,
    isPanelVisible: false,
}

const show = (id) => ({ activeLayerId: id, isPanelVisible: true })

const dataTable = (state = initialState, action) => {
    switch (action.type) {
        case types.MAP_NEW:
        case types.MAP_SET:
        case types.DOWNLOAD_MODE_CLOSE:
        case types.DOWNLOAD_MODE_OPEN:
            return initialState

        case types.DATA_TABLE_CLOSE:
            return { ...state, isPanelVisible: false }

        // Hides the panel only when the layer's table is the one on screen
        case types.DATA_TABLE_TOGGLE:
            return state.isPanelVisible && state.activeLayerId === action.id
                ? { ...state, isPanelVisible: false }
                : show(action.id)

        case types.DATA_TABLE_ACTIVE_LAYER_SET:
            return show(action.id)

        case types.LAYER_REMOVE:
            return state.activeLayerId === action.id ? initialState : state

        default:
            return state
    }
}

export default dataTable
