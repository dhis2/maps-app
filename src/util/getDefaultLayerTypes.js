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
            'Use this layer to compare values between organisation units, on one map or over time.'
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
            'Use this layer to see where events happen, for example to find clusters of cases. Events can be placed at their own location, their organisation unit or a data element holding a location, and in tracker programs also at the enrollment, the tracked entity or an attribute holding a location.'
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
            'Use this layer to see tracked entities, such as people, at their recorded location, and the relationships between them. Only tracked entities with a location are shown.'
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
            'Use this layer to see how facilities cover an area. Only organisation units with a point location are shown. Icons come from an organisation unit group set, such as facility type or ownership; without one, facilities are circles. With associated geometry, it can also show catchment areas.'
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
            'Use this layer as a backdrop for other layers, or to color organisation units by an organisation unit group set. It shows no data values, and gives context when no basemap is available, for example offline. With associated geometry, it can also show catchment areas.'
        ),
        descriptionUrl: `${DOCS_URL}#using_maps_org_unit_layer`,
    },
]
