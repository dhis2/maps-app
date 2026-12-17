import { Popover } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addLayer, editLayer } from '../../../actions/layers.js'
import { EXTERNAL_LAYER } from '../../../constants/layers.js'
import useAvailableLayerSources from '../../../hooks/useAvailableLayerSources.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import { isSplitViewMap } from '../../../util/helpers.js'
import {
    getLayerSourceId,
    getLayerSourceOrigin,
    LAYER_SOURCE_ORIGIN_DHIS2,
    matchesLayerSourceFilter,
} from '../../../util/layerSources.js'
import ManageLayerSourcesButton from '../../layerSources/ManageLayerSourcesButton.jsx'
import LayerSourceDetails from './LayerSourceDetails.jsx'
import LayerSourceRowList from './LayerSourceRowList.jsx'
import LayerSourceSearch from './LayerSourceSearch.jsx'
import LayerSourceTileList from './LayerSourceTileList.jsx'
import styles from './styles/AddLayerPopover.module.css'

const isDhis2LayerSource = (layer) =>
    getLayerSourceOrigin(layer) === LAYER_SOURCE_ORIGIN_DHIS2

const AddLayerPopover = ({ anchorEl, onClose, onManaging }) => {
    const isSplitView = useSelector((state) =>
        isSplitViewMap(state.map.mapViews)
    )
    const dispatch = useDispatch()
    const groupedLayerSources = useAvailableLayerSources()
    const [search, setSearch] = useState('')
    const [info, setInfo] = useState(null)
    const catalogRef = useRef(null)

    const dhis2LayerSources = groupedLayerSources.filter(isDhis2LayerSource)
    const listedLayerSources = groupedLayerSources.filter(
        (layer) => !isDhis2LayerSource(layer)
    )
    const matchingLayerSources = listedLayerSources.filter((layer) =>
        matchesLayerSourceFilter(layer, search)
    )

    // Back to the info button that opened the details
    const closeInfo = () => {
        info.button.focus()
        setInfo(null)
    }

    useKeyDown('Escape', () => (info ? closeInfo() : onClose()))

    const onShowInfo = (layer, { button, item }) => {
        const id = getLayerSourceId(layer)
        if (info?.id === id) {
            setInfo(null)
            return
        }
        const buttonBox = button.getBoundingClientRect()
        const itemBox = item.getBoundingClientRect()
        const catalog = catalogRef.current.getBoundingClientRect()
        setInfo({
            id,
            layer,
            button,
            top: itemBox.top - catalog.top,
            pointerTop: buttonBox.top + buttonBox.height / 2 - catalog.top,
        })
    }

    // The Manage dialog may disable the layer shown in the details
    const onManageClick = () => {
        setInfo(null)
        onManaging()
    }

    const onSearchChange = (value) => {
        setSearch(value)
        setInfo(null)
    }

    const onLayerSelect = (layer) => {
        let selectedLayer = layer
        if (layer.items) {
            selectedLayer = layer.items[0]?.items?.[0] || layer.items[0]
            delete selectedLayer.id
        }

        const config = { ...selectedLayer }
        const layerType = selectedLayer.layer

        dispatch(
            layerType === EXTERNAL_LAYER ? addLayer(config) : editLayer(config)
        )

        onClose()
    }

    return (
        <Popover
            arrow={false}
            reference={anchorEl}
            placement="bottom-start"
            maxWidth={700}
            onClickOutside={onClose}
            dataTest="addlayerpopover"
        >
            {isSplitView ? (
                <LayerSourceTileList
                    layers={groupedLayerSources}
                    isSplitView={isSplitView}
                    onLayerSelect={onLayerSelect}
                />
            ) : (
                <div className={styles.catalog} ref={catalogRef}>
                    <LayerSourceTileList
                        layers={dhis2LayerSources}
                        onLayerSelect={onLayerSelect}
                    />
                    <div className={styles.listHeader}>
                        {listedLayerSources.length > 0 && (
                            <LayerSourceSearch
                                value={search}
                                total={listedLayerSources.length}
                                onChange={onSearchChange}
                            />
                        )}
                        <ManageLayerSourcesButton onClick={onManageClick} />
                    </div>
                    {listedLayerSources.length > 0 && (
                        <LayerSourceRowList
                            layers={matchingLayerSources}
                            infoLayerId={info?.id}
                            onLayerSelect={onLayerSelect}
                            onShowInfo={onShowInfo}
                            onScroll={() => setInfo(null)}
                        />
                    )}
                    {info && (
                        // Before the details, which paint over its inner half
                        <span
                            className={styles.detailsPointer}
                            style={{ top: info.pointerTop }}
                        />
                    )}
                    {info && (
                        <LayerSourceDetails
                            key={info.id}
                            layer={info.layer}
                            top={info.top}
                            onClose={closeInfo}
                            onSelect={onLayerSelect}
                        />
                    )}
                </div>
            )}
        </Popover>
    )
}

AddLayerPopover.propTypes = {
    onClose: PropTypes.func.isRequired,
    onManaging: PropTypes.func.isRequired,
    anchorEl: PropTypes.object,
}

export default AddLayerPopover
