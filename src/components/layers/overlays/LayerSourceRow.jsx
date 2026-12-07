import i18n from '@dhis2/d2-i18n'
import { IconInfo16 } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import {
    getLayerSourceDataTest,
    getLayerSourceDescription,
    getLayerSourceLabel,
} from '../../../util/layerSources.js'
import styles from './styles/LayerSourceRow.module.css'

const LayerSourceRow = ({ layer, isInfoOpen, onClick, onShowInfo }) => {
    const label = getLayerSourceLabel(layer)
    const description = getLayerSourceDescription(layer)

    return (
        <div
            className={cx(styles.row, { [styles.infoOpen]: isInfoOpen })}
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
            <button
                type="button"
                className={styles.info}
                aria-label={i18n.t('About {{name}}', { name: label })}
                aria-expanded={isInfoOpen}
                onClick={(event) => {
                    event.stopPropagation()
                    onShowInfo(layer, event)
                }}
                data-test="addlayersource-info"
            >
                <IconInfo16 />
            </button>
        </div>
    )
}

LayerSourceRow.propTypes = {
    isInfoOpen: PropTypes.bool.isRequired,
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    onShowInfo: PropTypes.func.isRequired,
}

export default LayerSourceRow
