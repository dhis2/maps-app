import i18n from '@dhis2/d2-i18n'
import { SingleSelect, SingleSelectOption } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import {
    SORT_BY_NAME_ASC,
    SORT_BY_NAME_DESC,
    SORT_BY_TYPE,
} from '../../../util/layerSources.js'
import styles from './styles/LayerSourceSort.module.css'

const getSortOptions = () => [
    { value: SORT_BY_TYPE, label: i18n.t('Type') },
    { value: SORT_BY_NAME_ASC, label: i18n.t('Name A to Z') },
    { value: SORT_BY_NAME_DESC, label: i18n.t('Name Z to A') },
]

const LayerSourceSort = ({ sortBy, onChange, dataTest = 'addlayersort' }) => (
    <div className={styles.sort}>
        <SingleSelect
            dense
            prefix={i18n.t('Sort by')}
            selected={sortBy}
            onChange={({ selected }) => onChange(selected)}
            dataTest={dataTest}
        >
            {getSortOptions().map(({ value, label }) => (
                <SingleSelectOption key={value} value={value} label={label} />
            ))}
        </SingleSelect>
    </div>
)

LayerSourceSort.propTypes = {
    sortBy: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    dataTest: PropTypes.string,
}

export default LayerSourceSort
