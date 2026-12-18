import PropTypes from 'prop-types'
import React from 'react'
import { THEMATIC_LAYER } from '../../../constants/layers.js'
import { getLayerSourceId } from '../../../util/layerSources.js'
import LayerSourceTile from './LayerSourceTile.jsx'
import styles from './styles/LayerSourceTileList.module.css'

const LayerSourceTileList = ({
    layers,
    highlightedLayerId,
    infoLayerId,
    isSplitView,
    onLayerSelect,
    onShowInfo,
    onUnpin,
}) => {
    const displayedLayers = isSplitView
        ? layers.filter((layer) => layer.layer === THEMATIC_LAYER)
        : layers
    return (
        <div className={styles.layerList}>
            <div className={styles.list} data-test="addlayerlist">
                {displayedLayers.map((layer) => {
                    const id = getLayerSourceId(layer)
                    return (
                        <LayerSourceTile
                            key={id}
                            layer={layer}
                            isHighlighted={id === highlightedLayerId}
                            isInfoOpen={id === infoLayerId}
                            onClick={onLayerSelect}
                            onShowInfo={onShowInfo}
                            onUnpin={onUnpin}
                        />
                    )
                })}
            </div>
        </div>
    )
}

LayerSourceTileList.propTypes = {
    layers: PropTypes.array.isRequired,
    onLayerSelect: PropTypes.func.isRequired,
    highlightedLayerId: PropTypes.string,
    infoLayerId: PropTypes.string,
    isSplitView: PropTypes.bool,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default LayerSourceTileList
