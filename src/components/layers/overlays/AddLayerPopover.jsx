import i18n from '@dhis2/d2-i18n'
import { Popover } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useCallback, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addLayer, editLayer } from '../../../actions/layers.js'
import { EXTERNAL_LAYER, THEMATIC_LAYER } from '../../../constants/layers.js'
import useAvailableLayerSources from '../../../hooks/useAvailableLayerSources.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import usePinnedLayerSources from '../../../hooks/usePinnedLayerSources.js'
import { isSplitViewMap } from '../../../util/helpers.js'
import {
    getLayerSourceId,
    matchesLayerSourceFilter,
    sortLayerSources,
    splitPinnedLayerSources,
} from '../../../util/layerSources.js'
import ManageLayerSourcesButton from '../../layerSources/ManageLayerSourcesButton.jsx'
import LayerSourceDetails from './LayerSourceDetails.jsx'
import LayerSourceRowList from './LayerSourceRowList.jsx'
import LayerSourceSearch from './LayerSourceSearch.jsx'
import LayerSourceSort from './LayerSourceSort.jsx'
import LayerSourceTileList from './LayerSourceTileList.jsx'
import styles from './styles/AddLayerPopover.module.css'

const AddLayerPopover = ({
    anchorEl,
    sortBy,
    onClose,
    onManaging,
    onSortChange,
}) => {
    const isSplitView = useSelector((state) =>
        isSplitViewMap(state.map.mapViews)
    )
    const dispatch = useDispatch()
    const groupedLayerSources = useAvailableLayerSources()
    const { pinnedIds, togglePin, movePin } = usePinnedLayerSources()
    const [search, setSearch] = useState('')
    const [info, setInfo] = useState(null)
    const [toggledId, setToggledId] = useState(null)

    const { pinned, unpinned } = splitPinnedLayerSources(
        groupedLayerSources,
        pinnedIds
    )
    const matchingLayerSources = sortLayerSources(
        unpinned.filter((layer) => matchesLayerSourceFilter(layer, search)),
        sortBy
    )

    const onTogglePin = (layer) => {
        const id = getLayerSourceId(layer)
        setInfo(null)
        setToggledId(id)
        togglePin(id)
    }

    // Back to the info button that opened the details
    const closeInfo = () => {
        info.button.focus()
        setInfo(null)
    }

    useKeyDown('Escape', (event) => {
        // Already used to cancel moving a pinned tile
        if (event.defaultPrevented) {
            return
        }
        if (info) {
            closeInfo()
        } else {
            onClose({ restoreFocus: true })
        }
    })

    // Without a search field to focus, keyboard users start in the popover
    const setDialogRef = useCallback((node) => {
        if (node && !node.contains(document.activeElement)) {
            node.focus()
        }
    }, [])

    const dialogProps = {
        ref: setDialogRef,
        role: 'dialog',
        'aria-label': i18n.t('Add layer'),
        tabIndex: -1,
    }

    const onShowInfo = (layer, { button }) => {
        const id = getLayerSourceId(layer)
        setInfo(info?.id === id ? null : { id, layer, button })
    }

    // The Manage dialog may disable the layer shown in the details
    const onManageClick = () => {
        setInfo(null)
        onManaging()
    }

    const onSearchChange = (value) => {
        setSearch(value)
        setInfo(null)
        setToggledId(null)
    }

    const onSortByChange = (value) => {
        onSortChange(value)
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

    // Admins can turn off every layer, Thematic included
    const noLayers = (message) => (
        <div className={styles.noLayers} data-test="addlayerpopover-nolayers">
            {message}
        </div>
    )

    const splitViewContent = groupedLayerSources.some(
        (layer) => layer.layer === THEMATIC_LAYER
    ) ? (
        <LayerSourceTileList
            layers={groupedLayerSources}
            isSplitView={isSplitView}
            onLayerSelect={onLayerSelect}
        />
    ) : (
        noLayers(i18n.t('No layers are available for split view maps.'))
    )

    return (
        <Popover
            arrow={false}
            reference={anchorEl}
            placement="bottom-start"
            maxWidth={1020}
            onClickOutside={onClose}
            dataTest="addlayerpopover"
        >
            {isSplitView ? (
                <div {...dialogProps} className={styles.dialog}>
                    {splitViewContent}
                </div>
            ) : (
                <div
                    {...dialogProps}
                    className={cx(styles.dialog, styles.columns, {
                        [styles.withDetails]: info,
                    })}
                >
                    <div className={styles.catalog}>
                        {pinned.length > 0 && (
                            <LayerSourceTileList
                                layers={pinned}
                                highlightedLayerId={toggledId}
                                infoLayerId={info?.id}
                                onLayerSelect={onLayerSelect}
                                onReorder={movePin}
                                onShowInfo={onShowInfo}
                                onUnpin={onTogglePin}
                            />
                        )}
                        <div className={styles.listHeader}>
                            {unpinned.length > 0 && (
                                <>
                                    <LayerSourceSearch
                                        value={search}
                                        total={unpinned.length}
                                        onChange={onSearchChange}
                                    />
                                    <LayerSourceSort
                                        sortBy={sortBy}
                                        onChange={onSortByChange}
                                    />
                                </>
                            )}
                            <ManageLayerSourcesButton onClick={onManageClick} />
                        </div>
                        {groupedLayerSources.length === 0 &&
                            noLayers(i18n.t('No layers are available.'))}
                        {unpinned.length > 0 && (
                            <LayerSourceRowList
                                layers={matchingLayerSources}
                                highlightedLayerId={toggledId}
                                infoLayerId={info?.id}
                                onLayerSelect={onLayerSelect}
                                onPin={onTogglePin}
                                onShowInfo={onShowInfo}
                            />
                        )}
                    </div>
                    {info && (
                        <LayerSourceDetails
                            key={info.id}
                            layer={info.layer}
                            className={styles.details}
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
    sortBy: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    onManaging: PropTypes.func.isRequired,
    onSortChange: PropTypes.func.isRequired,
    anchorEl: PropTypes.object,
}

export default AddLayerPopover
