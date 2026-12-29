import { FALLBACK_BASEMAP_ID } from './basemaps.js'
import { MAP_SERVICE_KEY_TESTS } from './layers.js'

export const apiVersion = 40

export const DIGIT_GROUP_SEPARATOR_SPACE = 'SPACE'
export const DIGIT_GROUP_SEPARATOR_COMMA = 'COMMA'
export const DIGIT_GROUP_SEPARATOR_NONE = 'NONE'

export const DEFAULT_SYSTEM_SETTINGS = {
    keyDefaultBaseMap: FALLBACK_BASEMAP_ID,
    keyAnalysisDigitGroupSeparator: DIGIT_GROUP_SEPARATOR_NONE,
}

export const SYSTEM_SETTINGS = [
    'keyAnalysisDigitGroupSeparator',
    'keyAnalysisRelativePeriod',
    'keyHideDailyPeriods',
    'keyHideWeeklyPeriods',
    'keyHideBiWeeklyPeriods',
    'keyHideMonthlyPeriods',
    'keyHideBiMonthlyPeriods',
    'keyDefaultBaseMap',
    // Tracker API limit, 2.40 and 2.41+ names: see getTrackerMaxLimit
    // The server spells them with a capital K
    'KeyTrackedEntityInstanceMaxLimit',
    'KeyTrackedEntityMaxLimit',
    ...Object.keys(MAP_SERVICE_KEY_TESTS),
]

export const MAPS_ADMIN_AUTHORITY_IDS = [
    'ALL',
    'F_EXTERNAL_MAP_LAYER_PUBLIC_ADD',
]

export const MAPS_APP_NAMESPACE = 'DHIS2_MAPS_APP_CORE'
export const MAPS_APP_KEY_MANAGED_LAYER_SOURCES = 'MANAGED_LAYER_SOURCES'
export const MAPS_APP_KEY_PINNED_LAYER_SOURCES = 'PINNED_LAYER_SOURCES'
export const MAPS_APP_KEY_DISABLED_LAYER_SOURCES = 'DISABLED_LAYER_SOURCES'
