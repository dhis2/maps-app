import i18n from '@dhis2/d2-i18n'
import {
    THEMATIC_LAYER,
    EVENT_LAYER,
    TRACKED_ENTITY_LAYER,
    FACILITY_LAYER,
    ORG_UNIT_LAYER,
} from '../constants/layers.js'

const DOCS_URL =
    'https://docs.dhis2.org/en/use/user-guides/dhis-core-version-master/analysing-data/maps.html'

export const getDefaultLayerTypes = () => [
    {
        layer: THEMATIC_LAYER,
        type: i18n.t('Thematic'),
        img: 'images/thematic.png',
        detailsImg: 'images/thematic-details.png',
        opacity: 0.9,
        description: i18n.t(
            'Aggregated data values for a data item, period and organisation unit level.'
        ),
        descriptionComplement: i18n.t(
            'Organisation units with coordinates and matching data values appear on the map.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_thematic_layer`,
    },
    {
        layer: EVENT_LAYER,
        type: i18n.t('Events'),
        img: 'images/events.png',
        detailsImg: 'images/events-details.png',
        opacity: 0.8,
        eventClustering: true,
        description: i18n.t(
            'The location of events recorded in DHIS2 programs.'
        ),
        descriptionComplement: i18n.t(
            'Shows the individual events that have their own point or polygon coordinates.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_event_layer`,
    },
    {
        layer: TRACKED_ENTITY_LAYER,
        type: i18n.t('Tracked entities'),
        img: 'images/trackedentities.png',
        detailsImg: 'images/trackedentities-details.png',
        opacity: 0.5,
        description: i18n.t(
            'The location of tracked entities registered in DHIS2.'
        ),
        descriptionComplement: i18n.t(
            'Tracked entities with point or polygon coordinates appear on the map.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_tracked_entity_layer`,
    },
    {
        layer: FACILITY_LAYER,
        type: i18n.t('Facilities'),
        img: 'images/facilities.png',
        detailsImg: 'images/facilities-details.png',
        opacity: 1,
        description: i18n.t('Icons representing types of facilities.'),
        descriptionComplement: i18n.t(
            'Only point-type organisation units are shown.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_facility_layer`,
    },
    {
        layer: ORG_UNIT_LAYER,
        type: i18n.t('Org units'),
        img: 'images/orgunits.png',
        detailsImg: 'images/orgunits-details.png',
        opacity: 1,
        description: i18n.t(
            'The borders and locations of your organisation units.'
        ),
        descriptionComplement: i18n.t(
            'Useful when offline, without access to background maps.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_org_unit_layer`,
    },
]
