import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceOriginLabel } from '../../../util/layerSources.js'
import styles from './styles/LayerSourceOriginTag.module.css'

const LayerSourceOriginTag = ({ layer }) => {
    const origin = getLayerSourceOriginLabel(layer)

    return origin ? (
        <span className={styles.tag} data-test="addlayersource-origin">
            {origin}
        </span>
    ) : null
}

LayerSourceOriginTag.propTypes = {
    layer: PropTypes.object.isRequired,
}

export default LayerSourceOriginTag
