import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceKindLabel } from '../../../util/layerSources.js'
import styles from './styles/LayerSourceKindTag.module.css'

const LayerSourceKindTag = ({ layer }) => {
    const kind = getLayerSourceKindLabel(layer)

    return kind ? (
        <span className={styles.tag} data-test="addlayersource-kind">
            {kind}
        </span>
    ) : null
}

LayerSourceKindTag.propTypes = {
    layer: PropTypes.object.isRequired,
}

export default LayerSourceKindTag
