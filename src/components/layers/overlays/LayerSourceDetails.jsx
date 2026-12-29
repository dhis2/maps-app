import i18n from '@dhis2/d2-i18n'
import { Button, IconCross16 } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useEffect, useRef } from 'react'
import { getLayerSourcePropertyTables } from '../../../util/layerSourceProperties.js'
import {
    getGroupedLayerNames,
    getLayerSourceDescriptionWithComplement,
    getLayerSourceLabel,
    getLayerSourceLink,
    getLayerSourceLinkLabel,
} from '../../../util/layerSources.js'
import LayerSourceOriginTag from './LayerSourceOriginTag.jsx'
import styles from './styles/LayerSourceDetails.module.css'

export const LAYER_SOURCE_DETAILS_ID = 'addlayersource-details'

const LayerSourceDetails = ({
    layer,
    className,
    focusOnOpen = true,
    onClose,
    onSelect,
}) => {
    const closeRef = useRef(null)

    // Keyboard and screen reader users land in the details they opened
    useEffect(() => {
        if (focusOnOpen) {
            closeRef.current?.focus({ preventScroll: true })
        }
    }, [focusOnOpen])

    const description = getLayerSourceDescriptionWithComplement(layer)
    const link = getLayerSourceLink(layer)
    const propertyTables = getLayerSourcePropertyTables(layer)
    const layerNames = getGroupedLayerNames(layer)
    const label = getLayerSourceLabel(layer)
    // DHIS2 layer types have a wider picture of what they can draw
    const image = layer.detailsImg || layer.img

    return (
        <section
            id={LAYER_SOURCE_DETAILS_ID}
            aria-label={label}
            className={cx(styles.details, className)}
            data-test="addlayersource-details"
        >
            <div className={styles.hero}>
                {image && <img src={image} className={styles.image} alt="" />}
                {onClose && (
                    <button
                        ref={closeRef}
                        type="button"
                        className={styles.close}
                        aria-label={i18n.t('Close')}
                        onClick={onClose}
                    >
                        <IconCross16 />
                    </button>
                )}
            </div>
            <div className={styles.title}>
                <div className={styles.name}>{label}</div>
                <div className={styles.origin}>
                    <LayerSourceOriginTag layer={layer} />
                </div>
            </div>
            <div className={styles.scroll}>
                <div className={styles.body}>
                    {description && (
                        <p className={styles.description}>{description}</p>
                    )}
                    {propertyTables.map(({ name, properties }) => (
                        <div key={name ?? 'properties'}>
                            {name && (
                                <div className={styles.dataset}>{name}</div>
                            )}
                            <dl className={styles.properties}>
                                {properties.map(({ label, value, url }) => (
                                    <div key={label}>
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
                                    </div>
                                ))}
                            </dl>
                        </div>
                    ))}
                    {layerNames.length > 0 && (
                        <div>
                            <div className={styles.includes}>
                                {i18n.t('Includes')}
                            </div>
                            <ul className={styles.layerNames}>
                                {layerNames.map((name) => (
                                    <li key={name}>{name}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {link && (
                        <a
                            href={link}
                            className={styles.link}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {getLayerSourceLinkLabel(layer)}
                        </a>
                    )}
                </div>
            </div>
            {onSelect && (
                <div className={styles.actions}>
                    <Button
                        primary
                        onClick={() => onSelect(layer)}
                        dataTest="addlayersource-details-add"
                    >
                        {i18n.t('Add layer')}
                    </Button>
                </div>
            )}
        </section>
    )
}

LayerSourceDetails.propTypes = {
    layer: PropTypes.object.isRequired,
    className: PropTypes.string,
    focusOnOpen: PropTypes.bool,
    onClose: PropTypes.func,
    onSelect: PropTypes.func,
}

export default LayerSourceDetails
