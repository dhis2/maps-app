import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useRef } from 'react'
import {
    getLayerSourceDataTest,
    getLayerSourceDescription,
    getLayerSourceLabel,
} from '../../../util/layerSources.js'
import { Checkbox } from '../../core/index.js'
import LayerSourceActions from './LayerSourceActions.jsx'
import LayerSourceOriginTag from './LayerSourceOriginTag.jsx'
import actionStyles from './styles/LayerSourceActions.module.css'
import styles from './styles/LayerSourceRow.module.css'

const LayerSourceRow = ({
    layer,
    checked,
    isHighlighted,
    isInfoOpen,
    showOrigin = true,
    onCheck,
    onClick,
    onPin,
    onShowInfo,
}) => {
    const label = getLayerSourceLabel(layer)
    const description = getLayerSourceDescription(layer)
    const ref = useRef(null)

    return (
        <div
            ref={ref}
            className={cx(styles.row, {
                [actionStyles.landed]: isHighlighted,
                [styles.infoOpen]: isInfoOpen,
            })}
            data-test={getLayerSourceDataTest(label)}
        >
            {onCheck && (
                <Checkbox
                    dataTest="layersource-checkbox"
                    checked={checked}
                    onChange={() => onCheck(layer)}
                />
            )}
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
                        {showOrigin && <LayerSourceOriginTag layer={layer} />}
                    </span>
                    {description && (
                        <span className={styles.description}>
                            {description}
                        </span>
                    )}
                </span>
            </button>
            <LayerSourceActions
                layer={layer}
                label={label}
                itemRef={ref}
                isHighlighted={isHighlighted}
                isInfoOpen={isInfoOpen}
                quiet
                onShowInfo={onShowInfo}
                onTogglePin={onPin}
            />
        </div>
    )
}

LayerSourceRow.propTypes = {
    isInfoOpen: PropTypes.bool.isRequired,
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    checked: PropTypes.bool,
    isHighlighted: PropTypes.bool,
    showOrigin: PropTypes.bool,
    onCheck: PropTypes.func,
    onPin: PropTypes.func,
    onShowInfo: PropTypes.func,
}

export default LayerSourceRow
