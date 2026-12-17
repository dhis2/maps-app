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
import { LAYER_SOURCE_DETAILS_ID } from './LayerSourceDetails.jsx'
import LayerSourceOriginTag from './LayerSourceOriginTag.jsx'
import styles from './styles/LayerSourceRow.module.css'

const LayerSourceRow = ({ layer, isInfoOpen, onClick, onShowInfo }) => {
    const label = getLayerSourceLabel(layer)
    const description = getLayerSourceDescription(layer)

    return (
        <div
            className={cx(styles.row, { [styles.infoOpen]: isInfoOpen })}
            data-test={getLayerSourceDataTest(label)}
        >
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
                    <span className={styles.title}>
                        <span className={styles.name}>{label}</span>
                        <LayerSourceOriginTag layer={layer} />
                    </span>
                    {description && (
                        <span className={styles.description}>
                            {description}
                        </span>
                    )}
                </span>
            </button>
            <button
                type="button"
                className={styles.info}
                aria-label={i18n.t('About {{name}}', { name: label })}
                aria-expanded={isInfoOpen}
                aria-controls={isInfoOpen ? LAYER_SOURCE_DETAILS_ID : undefined}
                onClick={(event) =>
                    onShowInfo(layer, {
                        button: event.currentTarget,
                        item: event.currentTarget.parentElement,
                    })
                }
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
