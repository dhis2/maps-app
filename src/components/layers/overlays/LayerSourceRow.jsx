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
        <div className={styles.row} data-test={getLayerSourceDataTest(label)}>
            <button
                type="button"
                className={styles.select}
                onClick={() => onClick(layer)}
            >
                {layer.img ? (
                    <img src={layer.img} className={styles.image} alt="" />
                ) : (
                    <span className={styles.noImage} />
                )}
                <span className={styles.text}>
                    <span className={styles.name}>{label}</span>
                    {description && (
                        <span className={styles.description}>
                            {description}
                        </span>
                    )}
                </span>
            </button>
        </div>
    )
}

LayerSourceRow.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
}

export default LayerSourceRow
