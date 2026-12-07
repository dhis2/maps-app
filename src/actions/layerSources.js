import * as types from '../constants/actionTypes.js'

// Initialize visible layerSources
export const initLayerSources = (newArray) => ({
    type: types.LAYER_SOURCES_INIT,
    payload: newArray,
})

// Add layerSource
export const addLayerSource = (id) => ({
    type: types.LAYER_SOURCE_ADD,
    payload: id,
})

// Remove layerSource
export const removeLayerSource = (id) => ({
    type: types.LAYER_SOURCE_REMOVE,
    payload: id,
})

// Pinned layer source ids of the current user, and whether they are stored
export const setPinnedLayerSources = ({ ids, stored }) => ({
    type: types.PINNED_LAYER_SOURCES_SET,
    payload: { ids, stored },
})
