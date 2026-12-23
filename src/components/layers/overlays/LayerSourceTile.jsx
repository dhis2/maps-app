import i18n from '@dhis2/d2-i18n'
import { Tooltip } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useLayoutEffect, useRef, useState } from 'react'
import {
    getLayerSourceDataTest,
    getLayerSourceLabel,
} from '../../../util/layerSources.js'
import LayerSourceActions from './LayerSourceActions.jsx'
import actionStyles from './styles/LayerSourceActions.module.css'
import styles from './styles/LayerSourceTile.module.css'

const LayerSourceTile = ({
    layer,
    isHighlighted,
    isInfoOpen,
    onClick,
    onShowInfo,
    onUnpin,
}) => {
    const { img } = layer
    const label = getLayerSourceLabel(layer)
    const ref = useRef(null)
    const nameRef = useRef(null)
    const actionsRef = useRef(null)
    const isPressOnActionRef = useRef(false)
    const [isTruncated, setIsTruncated] = useState(false)

    useLayoutEffect(() => {
        const { scrollWidth, clientWidth } = nameRef.current
        setIsTruncated(scrollWidth > clientWidth)
    }, [label])

    const content = (
        <div>
            {img ? (
                <img src={img} className={styles.image} alt="" />
            ) : (
                <div className={styles.noImage}>{i18n.t('External layer')}</div>
            )}
            <div ref={nameRef} className={styles.name}>
                {label}
            </div>
        </div>
    )

    return (
        <div
            ref={ref}
            className={cx(styles.container, {
                [actionStyles.landed]: isHighlighted,
                [styles.infoOpen]: isInfoOpen,
            })}
            onPointerDown={(event) => {
                isPressOnActionRef.current = Boolean(
                    actionsRef.current?.contains(event.target)
                )
            }}
            onClick={() => {
                // A press on a button released over the tile is not a click on the tile
                if (!isPressOnActionRef.current) {
                    onClick(layer)
                }
            }}
            data-test={getLayerSourceDataTest(label)}
        >
            {(onShowInfo || onUnpin) && (
                <div ref={actionsRef} className={styles.actions}>
                    <LayerSourceActions
                        layer={layer}
                        label={label}
                        itemRef={ref}
                        isPinned
                        isHighlighted={isHighlighted}
                        isInfoOpen={isInfoOpen}
                        onShowInfo={onShowInfo}
                        onTogglePin={onUnpin}
                    />
                </div>
            )}
            {isTruncated ? (
                <Tooltip
                    placement="bottom"
                    content={label}
                    openDelay={300}
                    closeDelay={100}
                    className={styles.tooltip}
                >
                    {content}
                </Tooltip>
            ) : (
                content
            )}
        </div>
    )
}

LayerSourceTile.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    isHighlighted: PropTypes.bool,
    isInfoOpen: PropTypes.bool,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default LayerSourceTile
