import PropTypes from 'prop-types'
import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { MAP_EVENT_FEATURE_FIT } from '../../constants/dataTable.js'
import useKeyDown from '../../hooks/useKeyDown.js'
import ShowInDataTableButton from '../datatable/ShowInDataTableButton.jsx'
import OrgUnitButton from '../orgunits/OrgUnitButton.jsx'
import styles from './styles/Popup.module.css'
import './styles/MaplibrePopup.css'

const Popup = (props, context) => {
    const {
        className = '',
        coordinates,
        orgUnitId,
        dataTableLayerId,
        featureId,
        onClose,
        children,
    } = props
    const { map, isPlugin } = context
    const container = useMemo(() => document.createElement('div'), [])
    // Where "Zoom to feature" moved the popup, until a click opens it elsewhere
    const [moved, setMoved] = useState(null)
    const position = moved?.from === coordinates ? moved.to : coordinates

    useKeyDown('Escape', () => map.closePopup())

    // Create and open popup on map
    useEffect(() => {
        container.className = className
        map.openPopup(container, position, onClose)
    }, [map, container, className, position, onClose])

    // The clicked spot can lie far from a small feature once the map zooms in to it
    useEffect(() => {
        if (!featureId) {
            return
        }
        const onFeatureFit = (event) => {
            if (
                event.layerId === dataTableLayerId &&
                event.featureId === featureId
            ) {
                setMoved({ from: coordinates, to: event.coordinates })
            }
        }
        map.on(MAP_EVENT_FEATURE_FIT, onFeatureFit)
        return () => map.off(MAP_EVENT_FEATURE_FIT, onFeatureFit)
    }, [map, dataTableLayerId, featureId, coordinates])

    // Close popup if component is unmounted
    useEffect(() => {
        return () => map.closePopup()
    }, [map])

    return createPortal(
        <>
            {children}
            {isPlugin === false && (orgUnitId || dataTableLayerId) && (
                <div className={styles.actions}>
                    {dataTableLayerId && featureId && (
                        <ShowInDataTableButton
                            layerId={dataTableLayerId}
                            featureId={featureId}
                        />
                    )}
                    {orgUnitId && <OrgUnitButton id={orgUnitId} />}
                </div>
            )}
        </>,
        container
    )
}

Popup.contextTypes = {
    map: PropTypes.object,
    isPlugin: PropTypes.bool,
}

Popup.propTypes = {
    coordinates: PropTypes.array.isRequired,
    onClose: PropTypes.func.isRequired,
    children: PropTypes.node,
    className: PropTypes.string,
    dataTableLayerId: PropTypes.string,
    featureId: PropTypes.string,
    orgUnitId: PropTypes.string,
}

export default Popup
