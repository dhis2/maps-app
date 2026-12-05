import * as types from '../constants/actionTypes.js'

// Tables stay open while the panel is closed, so it reopens on them
const initialState = {
    openIds: [],
    activeLayerId: null,
    isPanelVisible: false,
}

const show = (state, id) => ({
    openIds: state.openIds.includes(id)
        ? state.openIds
        : [...state.openIds, id],
    activeLayerId: id,
    isPanelVisible: true,
})

const hide = (state, id) => {
    const openIds = state.openIds.filter((openId) => openId !== id)
    return { ...state, openIds, isPanelVisible: openIds.length > 0 }
}

const dataTable = (state = initialState, action) => {
    switch (action.type) {
        case types.MAP_NEW:
        case types.MAP_SET:
        case types.DOWNLOAD_MODE_CLOSE:
        case types.DOWNLOAD_MODE_OPEN:
            return initialState

        case types.DATA_TABLE_CLOSE:
            return { ...state, isPanelVisible: false }

        // Hides the table only when it is the one on screen
        case types.DATA_TABLE_TOGGLE:
            return state.isPanelVisible && state.activeLayerId === action.id
                ? hide(state, action.id)
                : show(state, action.id)

        case types.DATA_TABLE_ACTIVE_LAYER_SET:
            return show(state, action.id)

        case types.LAYER_REMOVE:
            return {
                ...state,
                openIds: state.openIds.filter((id) => id !== action.id),
            }

        default:
            return state
    }
}

export default dataTable
