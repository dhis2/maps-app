import i18n from '@dhis2/d2-i18n'
import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceId } from '../../../util/layerSources.js'
import LayerSourceRow from './LayerSourceRow.jsx'
import styles from './styles/LayerSourceRowList.module.css'

const LayerSourceRowList = ({
    layers,
    highlightedLayerId,
    infoLayerId,
    onLayerSelect,
    onPin,
    onShowInfo,
    onScroll,
}) => (
    <div
        className={styles.list}
        onScroll={onScroll}
        data-test="addlayersourcelist"
    >
        {layers.length ? (
            layers.map((layer) => {
                const id = getLayerSourceId(layer)
                return (
                    <LayerSourceRow
                        key={id}
                        layer={layer}
                        isHighlighted={id === highlightedLayerId}
                        isInfoOpen={id === infoLayerId}
                        onClick={onLayerSelect}
                        onPin={onPin}
                        onShowInfo={onShowInfo}
                    />
                )
            })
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
    onPin: PropTypes.func.isRequired,
    onScroll: PropTypes.func.isRequired,
    onShowInfo: PropTypes.func.isRequired,
    highlightedLayerId: PropTypes.string,
    infoLayerId: PropTypes.string,
}

export default LayerSourceRowList
