import i18n from '@dhis2/d2-i18n'
import { Button, IconCross16 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
    getGroupedLayerNames,
    getLayerSourceDescriptionWithComplement,
    getLayerSourceFacts,
    getLayerSourceLabel,
    getLayerSourceLink,
} from '../../../util/layerSources.js'
import LayerSourceOriginTag from './LayerSourceOriginTag.jsx'
import styles from './styles/LayerSourceDetails.module.css'

const WINDOW_MARGIN = 8

export const LAYER_SOURCE_DETAILS_ID = 'addlayersource-details'

const LayerSourceDetails = ({ layer, top, onClose, onSelect }) => {
    const ref = useRef(null)
    const closeRef = useRef(null)
    const [offsetTop, setOffsetTop] = useState(top)

    // Keyboard and screen reader users land in the details they opened
    useEffect(() => {
        closeRef.current.focus({ preventScroll: true })
    }, [])

    // Lined up with its row, unless that pushes it below the window
    useLayoutEffect(() => {
        const { bottom } = ref.current.getBoundingClientRect()
        const overflow = bottom - (window.innerHeight - WINDOW_MARGIN)
        if (overflow > 0) {
            setOffsetTop(Math.max(0, top - overflow))
        }
    }, [top])

    const description = getLayerSourceDescriptionWithComplement(layer)
    const link = getLayerSourceLink(layer)
    const facts = getLayerSourceFacts(layer)
    const layerNames = getGroupedLayerNames(layer)
    const label = getLayerSourceLabel(layer)
    // Built-in layer types have a wider picture of what they can draw
    const image = layer.detailsImg || layer.img

    return (
        <section
            ref={ref}
            id={LAYER_SOURCE_DETAILS_ID}
            aria-label={label}
            className={styles.details}
            style={{ top: offsetTop }}
            data-test="addlayersource-details"
        >
            <button
                ref={closeRef}
                type="button"
                className={styles.close}
                aria-label={i18n.t('Close')}
                onClick={onClose}
            >
                <IconCross16 />
            </button>
            {image && <img src={image} className={styles.image} alt="" />}
            <div className={styles.name}>{label}</div>
            <div className={styles.origin}>
                <LayerSourceOriginTag layer={layer} />
            </div>
            {description && <p className={styles.description}>{description}</p>}
            {link && (
                <a href={link} target="_blank" rel="noreferrer">
                    {i18n.t('More information')}
                </a>
            )}
            {facts.length > 0 && (
                <dl className={styles.facts}>
                    {facts.map(({ label, value, url }) => (
                        <React.Fragment key={label}>
                            <dt>{label}</dt>
                            <dd>
                                {url ? (
                                    <a
                                        href={url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {value}
                                    </a>
                                ) : (
                                    value
                                )}
                            </dd>
                        </React.Fragment>
                    ))}
                </dl>
            )}
            {layerNames.length > 0 && (
                <>
                    <div className={styles.includes}>{i18n.t('Includes')}</div>
                    <ul className={styles.layerNames}>
                        {layerNames.map((name) => (
                            <li key={name}>{name}</li>
                        ))}
                    </ul>
                </>
            )}
            <div className={styles.actions}>
                <Button
                    small
                    primary
                    onClick={() => onSelect(layer)}
                    dataTest="addlayersource-details-add"
                >
                    {i18n.t('Add layer')}
                </Button>
            </div>
        </section>
    )
}

LayerSourceDetails.propTypes = {
    layer: PropTypes.object.isRequired,
    top: PropTypes.number.isRequired,
    onClose: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired,
}

export default LayerSourceDetails
