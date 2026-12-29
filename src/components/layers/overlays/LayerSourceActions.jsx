import i18n from '@dhis2/d2-i18n'
import { IconEdit16, IconInfo16 } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useEffect, useRef } from 'react'
import { LAYER_SOURCE_DETAILS_ID } from './LayerSourceDetails.jsx'
import PinIcon from './PinIcon.jsx'
import styles from './styles/LayerSourceActions.module.css'

// Edit, info and pin buttons of a layer tile or row
const LayerSourceActions = ({
    layer,
    label,
    itemRef,
    isPinned,
    isHighlighted,
    isInfoOpen,
    quiet,
    onEdit,
    onShowInfo,
    onTogglePin,
}) => {
    const pinRef = useRef(null)

    // Pinning or unpinning moves the layer: keep it in view and keep focus on it
    useEffect(() => {
        if (isHighlighted) {
            itemRef.current.scrollIntoView({ block: 'nearest' })
            pinRef.current?.focus({ preventScroll: true })
        }
    }, [isHighlighted, itemRef])

    const actionClassName = cx(styles.action, { [styles.quiet]: quiet })

    return (
        <>
            {onEdit && (
                <button
                    type="button"
                    className={actionClassName}
                    aria-label={i18n.t('Configure {{name}}', { name: label })}
                    onClick={(event) => {
                        event.stopPropagation()
                        onEdit(layer)
                    }}
                    data-test="layersource-edit"
                >
                    <IconEdit16 />
                </button>
            )}
            {onShowInfo && (
                <button
                    type="button"
                    className={actionClassName}
                    aria-label={i18n.t('About {{name}}', { name: label })}
                    aria-expanded={isInfoOpen}
                    aria-controls={
                        isInfoOpen ? LAYER_SOURCE_DETAILS_ID : undefined
                    }
                    onClick={(event) => {
                        event.stopPropagation()
                        onShowInfo(layer, { button: event.currentTarget })
                    }}
                    data-test="addlayersource-info"
                >
                    <IconInfo16 />
                </button>
            )}
            {onTogglePin && (
                <button
                    ref={pinRef}
                    type="button"
                    className={cx(actionClassName, styles.pin, {
                        [styles.pinned]: isPinned,
                    })}
                    aria-label={
                        isPinned
                            ? i18n.t('Unpin {{name}}', { name: label })
                            : i18n.t('Pin {{name}}', { name: label })
                    }
                    onClick={(event) => {
                        event.stopPropagation()
                        onTogglePin(layer)
                    }}
                    data-test={
                        isPinned ? 'addlayersource-unpin' : 'addlayersource-pin'
                    }
                >
                    <PinIcon filled={isPinned} />
                </button>
            )}
        </>
    )
}

LayerSourceActions.propTypes = {
    itemRef: PropTypes.object.isRequired,
    label: PropTypes.string.isRequired,
    layer: PropTypes.object.isRequired,
    isHighlighted: PropTypes.bool,
    isInfoOpen: PropTypes.bool,
    isPinned: PropTypes.bool,
    quiet: PropTypes.bool,
    onEdit: PropTypes.func,
    onShowInfo: PropTypes.func,
    onTogglePin: PropTypes.func,
}

export default LayerSourceActions
