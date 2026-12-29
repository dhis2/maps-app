import i18n from '@dhis2/d2-i18n'
import { EARTH_ENGINE_LAYER } from '../layers.js'
import { EE_WEEKLY } from '../periods.js'

export default function createConfig() {
    return {
        layer: EARTH_ENGINE_LAYER,
        layerId: 'UCSB-CHG/CHIRPS/WEEKLY/precipitation',
        datasetId: 'UCSB-CHG/CHIRPS/DAILY',
        grouping: {
            group: {
                img: 'images/precipitation.png',
                id: 'precipitation',
                type: 'data',
                name: i18n.t('Precipitation'),
                description: i18n.t('Estimated rainfall for each period.'),
                descriptionComplement: i18n.t(
                    'Estimates combine ground observations with satellite imagery or weather models, depending on the dataset.'
                ),
                excludeOnSwitch: ['band'],
                matchOnSwitch: ['periodType'],
            },
            subGroup: {
                id: 'precipitation_chirps',
                type: 'period',
                name: i18n.t('CHIRPS'),
                excludeOnSwitch: ['period', 'style'],
            },
        },
        format: 'ImageCollection',
        img: 'images/precipitation.png',
        name: i18n.t('Precipitation weekly CHIRPS'),
        description: i18n.t(
            'Rainfall estimates from satellite imagery and weather stations.'
        ),
        descriptionComplement: i18n.t(
            'Combines satellite imagery with in-situ station data and provides rainfall-focused estimates over land at higher spatial resolution but with a longer lag in data availability.'
        ),
        source: 'Climate Hazards Center / UCSB',
        sourceUrl:
            'https://developers.google.com/earth-engine/datasets/catalog/UCSB-CHG_CHIRPS_DAILY',
        sourceDataset: 'CHIRPS',
        unit: i18n.t('millimeter'),
        resolution: {
            spatial: i18n.t('~5.5 kilometers'),
            temporal: i18n.t('Weekly (aggregated from Daily data)'),
            temporalCoverage: i18n.t('Since January 1981'),
        },
        aggregations: ['min', 'max', 'mean', 'median', 'stdDev', 'variance'],
        defaultAggregations: ['mean', 'min', 'max'],
        periodType: EE_WEEKLY,
        periodReducer: EE_WEEKLY,
        periodReducerType: 'sum',
        filters: [
            {
                type: 'eq',
                arguments: ['system:index', '$1'],
            },
        ],
        band: 'precipitation',
        style: {
            min: 0,
            max: 400,
            palette: [
                '#f7fbff',
                '#deebf7',
                '#c6dbef',
                '#9ecae1',
                '#6baed6',
                '#4292c6',
                '#2171b5',
                '#08519c',
                '#08306b',
            ],
        },
        maskOperator: 'gt',
        opacity: 0.9,
    }
}
