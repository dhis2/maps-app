import i18n from '@dhis2/d2-i18n'
import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceLabel } from '../../util/layerSources.js'
import { Checkbox } from '../core/index.js'
import LayerSourceOriginTag from '../layers/overlays/LayerSourceOriginTag.jsx'
import styles from './styles/LayerSource.module.css'

const LayerSource = ({ layerSource, isEnabled, onToggle, showOrigin }) => {
    const { img, description, descriptionComplement, source } = layerSource

    return (
        <div className={styles.layerSource} onClick={onToggle}>
            <Checkbox
                dataTest="layersource-checkbox"
                checked={isEnabled}
                dense={false}
                onChange={() => {}}
            />
            <img src={img} alt="" className={styles.image} />
            <div className={styles.layerSourceInfo}>
                <div className={styles.title}>
                    <h2>{getLayerSourceLabel(layerSource)}</h2>
                    {showOrigin && <LayerSourceOriginTag layer={layerSource} />}
                </div>
                {description && <p>{description}</p>}
                {descriptionComplement && <p>{descriptionComplement}</p>}
                {source && (
                    <div className={styles.source}>
                        {i18n.t('Source')}: {source}
                    </div>
                )}
            </div>
        </div>
    )
}

LayerSource.propTypes = {
    isEnabled: PropTypes.bool.isRequired,
    layerSource: PropTypes.object.isRequired,
    onToggle: PropTypes.func.isRequired,
    showOrigin: PropTypes.bool,
}

export default LayerSource
