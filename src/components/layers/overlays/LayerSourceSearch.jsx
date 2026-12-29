import i18n from '@dhis2/d2-i18n'
import { IconSearch16, Input } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import styles from './styles/LayerSourceSearch.module.css'

const LayerSourceSearch = ({
    value,
    total,
    onChange,
    dataTest = 'addlayersearch',
}) => (
    <div className={styles.search}>
        <Input
            dense
            clearable
            initialFocus
            prefixIcon={<IconSearch16 />}
            ariaLabel={i18n.t('Search layers')}
            placeholder={i18n.t('Search {{count}} layer', {
                count: total,
                defaultValue_plural: 'Search {{count}} layers',
            })}
            value={value}
            onChange={({ value }) => onChange(value)}
            dataTest={dataTest}
        />
    </div>
)

LayerSourceSearch.propTypes = {
    total: PropTypes.number.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    dataTest: PropTypes.string,
}

export default LayerSourceSearch
