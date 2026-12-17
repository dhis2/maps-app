import i18n from '@dhis2/d2-i18n'
import { IconSearch16, Input, Popover } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addLayer, editLayer } from '../../../actions/layers.js'
import { EXTERNAL_LAYER } from '../../../constants/layers.js'
import useAvailableLayerSources from '../../../hooks/useAvailableLayerSources.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import { isSplitViewMap } from '../../../util/helpers.js'
import {
    getLayerSourceOrigin,
    LAYER_SOURCE_ORIGIN_DHIS2,
    matchesLayerSourceFilter,
} from '../../../util/layerSources.js'
import ManageLayerSourcesButton from '../../layerSources/ManageLayerSourcesButton.jsx'
import LayerSourceList from './LayerSourceList.jsx'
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

    const dhis2LayerSources = groupedLayerSources.filter(isDhis2LayerSource)
    const listedLayerSources = groupedLayerSources.filter(
        (layer) => !isDhis2LayerSource(layer)
    )
    const matchingLayerSources = listedLayerSources.filter((layer) =>
        matchesLayerSourceFilter(layer, search)
    )

    useKeyDown('Escape', onClose)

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
                <div className={styles.catalog}>
                    <LayerSourceTileList
                        layers={dhis2LayerSources}
                        onLayerSelect={onLayerSelect}
                    />
                    <div className={styles.listHeader}>
                        {listedLayerSources.length > 0 && (
                            <div className={styles.search}>
                                <Input
                                    dense
                                    clearable
                                    prefixIcon={<IconSearch16 />}
                                    ariaLabel={i18n.t('Search layers')}
                                    placeholder={i18n.t(
                                        'Search {{count}} layer',
                                        {
                                            count: listedLayerSources.length,
                                            defaultValue_plural:
                                                'Search {{count}} layers',
                                        }
                                    )}
                                    value={search}
                                    onChange={({ value }) => setSearch(value)}
                                    dataTest="addlayersearch"
                                />
                            </div>
                        )}
                        <ManageLayerSourcesButton onClick={onManaging} />
                    </div>
                    {listedLayerSources.length > 0 && (
                        <LayerSourceList
                            layers={matchingLayerSources}
                            onLayerSelect={onLayerSelect}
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
