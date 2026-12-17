import PropTypes from 'prop-types'
import React from 'react'
import { THEMATIC_LAYER } from '../../../constants/layers.js'
import { getLayerSourceId } from '../../../util/layerSources.js'
import LayerSourceTile from './LayerSourceTile.jsx'
import styles from './styles/LayerSourceTileList.module.css'

const LayerSourceTileList = ({ layers, isSplitView, onLayerSelect }) => {
    const displayedLayers = isSplitView
        ? layers.filter((layer) => layer.layer === THEMATIC_LAYER)
        : layers
    return (
        <div className={styles.layerList}>
            <div className={styles.list} data-test="addlayerlist">
                {displayedLayers.map((layer) => (
                    <LayerSourceTile
                        key={getLayerSourceId(layer)}
                        onClick={onLayerSelect}
                        layer={layer}
                    />
                ))}
            </div>
        </div>
    )
}

LayerSourceTileList.propTypes = {
    layers: PropTypes.array.isRequired,
    onLayerSelect: PropTypes.func.isRequired,
    isSplitView: PropTypes.bool,
}

export default LayerSourceTileList
