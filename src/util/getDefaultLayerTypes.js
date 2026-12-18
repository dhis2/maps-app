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
        description: i18n.t('Aggregated data by organisation unit.'),
        descriptionComplement: i18n.t(
            'Works with indicators, data elements, reporting rates, program indicators, event data items and calculations. Shown as colored areas or sized bubbles, for one period, a timeline or periods side by side. Values come from the analytics tables.'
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
        description: i18n.t('Locations of individual program events.'),
        descriptionComplement: i18n.t(
            'Events can be placed at their own location or their organisation unit, or, depending on the program, at their enrollment, tracked entity, or a data element or attribute holding a location. Show every event or group nearby ones, color them by a data item and filter them by data values. Events come from the analytics tables.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_event_layer`,
    },
    {
        layer: TRACKED_ENTITY_LAYER,
        type: i18n.t('Tracked entities'),
        img: 'images/trackedentities.png',
        detailsImg: 'images/trackedentities-details.png',
        opacity: 0.5,
        description: i18n.t('Locations of individual tracked entities.'),
        descriptionComplement: i18n.t(
            'Choose a tracked entity type, optionally narrowed by program, enrollment status, follow-up, and enrollment or last updated date. Each tracked entity can have a buffer around it, and relationships between tracked entities can be drawn as lines.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_tracked_entity_layer`,
    },
    {
        layer: FACILITY_LAYER,
        type: i18n.t('Facilities'),
        img: 'images/facilities.png',
        detailsImg: 'images/facilities-details.png',
        opacity: 1,
        description: i18n.t('Locations of facilities, by type.'),
        descriptionComplement: i18n.t(
            'Shows organisation units that have a point location. Icons come from an organisation unit group set, such as facility type or ownership; without one, facilities are circles. Catchment areas can be shown from associated geometry, or a buffer drawn around each facility.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_facility_layer`,
    },
    {
        layer: ORG_UNIT_LAYER,
        type: i18n.t('Org units'),
        img: 'images/orgunits.png',
        detailsImg: 'images/orgunits-details.png',
        opacity: 1,
        description: i18n.t('Borders and locations of organisation units.'),
        descriptionComplement: i18n.t(
            'Choose them by level, group or user organisation unit. Color them by an organisation unit group set, label them with their names, or show associated geometry such as catchment areas. Needs no data, and gives context when no basemap is available, for example offline.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_org_unit_layer`,
    },
]
