import i18n from '@dhis2/d2-i18n'
import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceId } from '../../../util/layerSources.js'
import LayerSourceRow from './LayerSourceRow.jsx'
import styles from './styles/LayerSourceRowList.module.css'

const LayerSourceRowList = ({ layers, onLayerSelect }) => (
    <div className={styles.list} data-test="addlayersourcelist">
        {layers.length ? (
            layers.map((layer) => (
                <LayerSourceRow
                    key={getLayerSourceId(layer)}
                    layer={layer}
                    onClick={onLayerSelect}
                />
            ))
        ) : (
            <div className={styles.empty}>
                {i18n.t('No layers match the search')}
            </div>
        )}
    </div>
)

LayerSourceRowList.propTypes = {
    layers: PropTypes.array.isRequired,
    onLayerSelect: PropTypes.func.isRequired,
}

export default LayerSourceRowList
