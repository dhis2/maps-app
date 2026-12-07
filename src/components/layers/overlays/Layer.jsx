import i18n from '@dhis2/d2-i18n'
import { Tooltip } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { getLayerSourceDataTest } from '../../../util/layerSources.js'
import PinIcon from './PinIcon.jsx'
import styles from './styles/Layer.module.css'

const Layer = ({ layer, onClick, onUnpin }) => {
    const { img, type, name } = layer
    const label = name || i18n.t(type)

    return (
        <div
            className={styles.container}
            onClick={() => onClick(layer)}
            data-test={getLayerSourceDataTest(label)}
        >
            {onUnpin && (
                <button
                    type="button"
                    className={styles.unpin}
                    aria-label={i18n.t('Unpin {{name}}', { name: label })}
                    onClick={(event) => {
                        event.stopPropagation()
                        onUnpin(layer)
                    }}
                    data-test="addlayersource-unpin"
                >
                    <PinIcon filled />
                </button>
            )}
            <Tooltip
                placement="bottom"
                content={label}
                openDelay={300}
                closeDelay={100}
                className={styles.tooltip}
            >
                <div>
                    {img ? (
                        <img src={img} className={styles.image} alt="" />
                    ) : (
                        <div className={styles.noImage}>
                            {i18n.t('External layer')}
                        </div>
                    )}
                    <div className={styles.name}>{label}</div>
                </div>
            </Tooltip>
        </div>
    )
}

Layer.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    onUnpin: PropTypes.func,
}

export default Layer
