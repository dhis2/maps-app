import * as types from '../constants/actionTypes.js'

// Earth Engine layer ids an admin made available, with their save state (see useLayerSourceIds)
export const setManagedLayerSources = (managed) => ({
    type: types.MANAGED_LAYER_SOURCES_SET,
    payload: managed,
})

// Description, link and image of external layers, by external layer id
export const setExternalLayerDetails = (detailsById) => ({
    type: types.EXTERNAL_LAYER_DETAILS_SET,
    payload: detailsById,
})

// Pinned layer source ids of the current user: shown (ids), last saved
// (savedIds), whether their key exists (stored) or failed to load (loadFailed)
export const setPinnedLayerSources = (pinned) => ({
    type: types.PINNED_LAYER_SOURCES_SET,
    payload: pinned,
})

// DHIS2 layer types and external layers an admin turned off, with their save state (see useLayerSourceIds)
export const setDisabledLayerSources = (disabled) => ({
    type: types.DISABLED_LAYER_SOURCES_SET,
    payload: disabled,
})
