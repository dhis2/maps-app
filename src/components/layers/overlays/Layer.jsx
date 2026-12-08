import i18n from '@dhis2/d2-i18n'
import { IconInfo16, Tooltip } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getLayerSourceDataTest } from '../../../util/layerSources.js'
import PinIcon from './PinIcon.jsx'
import styles from './styles/Layer.module.css'

const stopPropagation = (event) => event.stopPropagation()

// A press on a tile's button never starts moving the tile
const keepTileStill = {
    onMouseDown: stopPropagation,
    onTouchStart: stopPropagation,
}

const Layer = ({
    layer,
    isHighlighted,
    isInfoOpen,
    isReordering,
    onClick,
    onShowInfo,
    onUnpin,
}) => {
    const { img, type, name } = layer
    const label = name || i18n.t(type)
    const ref = useRef(null)
    const nameRef = useRef(null)
    const actionsRef = useRef(null)
    const isPressOnActionRef = useRef(false)
    const [isTruncated, setIsTruncated] = useState(false)

    useLayoutEffect(() => {
        const { scrollWidth, clientWidth } = nameRef.current
        setIsTruncated(scrollWidth > clientWidth)
    }, [label])

    useEffect(() => {
        if (isHighlighted) {
            ref.current.scrollIntoView({ block: 'nearest' })
        }
    }, [isHighlighted])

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
                [styles.highlighted]: isHighlighted,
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
                    {onShowInfo && (
                        <button
                            type="button"
                            {...keepTileStill}
                            className={styles.action}
                            aria-label={i18n.t('About {{name}}', {
                                name: label,
                            })}
                            aria-expanded={isInfoOpen}
                            onClick={(event) => {
                                event.stopPropagation()
                                onShowInfo(layer, event)
                            }}
                            data-test="addlayersource-info"
                        >
                            <IconInfo16 />
                        </button>
                    )}
                    {onUnpin && (
                        <button
                            type="button"
                            {...keepTileStill}
                            className={cx(styles.action, styles.pinned)}
                            aria-label={i18n.t('Unpin {{name}}', {
                                name: label,
                            })}
                            onClick={(event) => {
                                event.stopPropagation()
                                onUnpin(layer)
                            }}
                            data-test="addlayersource-unpin"
                        >
                            <PinIcon filled />
                        </button>
                    )}
                </div>
            )}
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
        </div>
    )
}

Layer.propTypes = {
    layer: PropTypes.object.isRequired,
    onClick: PropTypes.func.isRequired,
    isHighlighted: PropTypes.bool,
    isInfoOpen: PropTypes.bool,
    isReordering: PropTypes.bool,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default Layer
