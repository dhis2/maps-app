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
    dragHandle,
    isHighlighted,
    isInfoOpen,
    isReordering,
    onClick,
    onShowInfo,
    onUnpin,
}) => {
    const { img } = layer
    const label = getLayerSourceLabel(layer)
    const ref = useRef(null)
    const nameRef = useRef(null)
    const [isTruncated, setIsTruncated] = useState(false)

    useLayoutEffect(() => {
        const { scrollWidth, clientWidth } = nameRef.current
        setIsTruncated(scrollWidth > clientWidth)
    }, [label])

    const content = (
        <span className={styles.content}>
            {img ? (
                <img src={img} className={styles.image} alt="" />
            ) : (
                <span className={styles.noImage}>
                    {i18n.t('External layer')}
                </span>
            )}
            <span ref={nameRef} className={styles.name}>
                {label}
            </span>
        </span>
    )

    return (
        <div
            ref={ref}
            className={cx(styles.container, {
                [actionStyles.landed]: isHighlighted,
                [styles.infoOpen]: isInfoOpen,
            })}
            data-test={getLayerSourceDataTest(label)}
        >
            {(onShowInfo || onUnpin) && (
                <div className={styles.actions}>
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
            <button
                type="button"
                {...dragHandle?.props}
                ref={dragHandle?.ref}
                className={styles.select}
                onClick={() => onClick(layer)}
                data-test="addlayersource-select"
            >
                {isTruncated && !isReordering ? (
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
            </button>
        </div>
    )
}

LayerSourceTile.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    // Moves the tile by mouse, touch or Space
    dragHandle: PropTypes.shape({
        props: PropTypes.object,
        ref: PropTypes.func,
    }),
    isHighlighted: PropTypes.bool,
    isInfoOpen: PropTypes.bool,
    isReordering: PropTypes.bool,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default LayerSourceTile
