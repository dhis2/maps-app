import PropTypes from 'prop-types'
import React from 'react'
import {
    getLayerSourceDataTest,
    getLayerSourceDescription,
    getLayerSourceLabel,
} from '../../../util/layerSources.js'
import styles from './styles/LayerSourceRow.module.css'

const LayerSourceRow = ({ layer, onClick }) => {
    const label = getLayerSourceLabel(layer)
    const description = getLayerSourceDescription(layer)

    return (
        <div
            className={styles.row}
            onClick={() => onClick(layer)}
            data-test={getLayerSourceDataTest(label)}
        >
            {layer.img ? (
                <img src={layer.img} className={styles.image} alt="" />
            ) : (
                <div className={styles.noImage} />
            )}
            <div className={styles.text}>
                <div className={styles.name}>{label}</div>
                {description && (
                    <div className={styles.description}>{description}</div>
                )}
            </div>
        </div>
    )
}

LayerSourceRow.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
}

export default LayerSourceRow
