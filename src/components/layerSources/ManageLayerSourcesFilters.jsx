import i18n from '@dhis2/d2-i18n'
import { SingleSelect, SingleSelectOption } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import {
    LAYER_SOURCE_FILTER_ALL,
    LAYER_SOURCE_ORIGIN_DHIS2,
    LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
    LAYER_SOURCE_ORIGIN_EXTERNAL,
    LAYER_SOURCE_STATUS_DISABLED,
    LAYER_SOURCE_STATUS_ENABLED,
    getOriginLabel,
} from '../../util/layerSources.js'
import styles from './styles/ManageLayerSourcesFilters.module.css'

const getTypeOptions = () => [
    { value: LAYER_SOURCE_FILTER_ALL, label: i18n.t('All') },
    ...[
        LAYER_SOURCE_ORIGIN_DHIS2,
        LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
        LAYER_SOURCE_ORIGIN_EXTERNAL,
    ].map((origin) => ({ value: origin, label: getOriginLabel(origin) })),
]

const getStatusOptions = () => [
    { value: LAYER_SOURCE_FILTER_ALL, label: i18n.t('All') },
    { value: LAYER_SOURCE_STATUS_ENABLED, label: i18n.t('Enabled') },
    { value: LAYER_SOURCE_STATUS_DISABLED, label: i18n.t('Disabled') },
]

const FilterSelect = ({ prefix, selected, options, onChange, dataTest }) => (
    <div className={styles.select}>
        <SingleSelect
            dense
            prefix={prefix}
            selected={selected}
            onChange={({ selected }) => onChange(selected)}
            dataTest={dataTest}
        >
            {options.map(({ value, label }) => (
                <SingleSelectOption key={value} value={value} label={label} />
            ))}
        </SingleSelect>
    </div>
)

FilterSelect.propTypes = {
    dataTest: PropTypes.string.isRequired,
    options: PropTypes.array.isRequired,
    prefix: PropTypes.string.isRequired,
    selected: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
}

const ManageLayerSourcesFilters = ({
    origin,
    status,
    onOriginChange,
    onStatusChange,
}) => (
    <>
        <FilterSelect
            prefix={i18n.t('Type')}
            selected={origin}
            options={getTypeOptions()}
            onChange={onOriginChange}
            dataTest="managelayersources-type"
        />
        <FilterSelect
            prefix={i18n.t('Status')}
            selected={status}
            options={getStatusOptions()}
            onChange={onStatusChange}
            dataTest="managelayersources-status"
        />
    </>
)

ManageLayerSourcesFilters.propTypes = {
    origin: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
    onOriginChange: PropTypes.func.isRequired,
    onStatusChange: PropTypes.func.isRequired,
}

export default ManageLayerSourcesFilters
