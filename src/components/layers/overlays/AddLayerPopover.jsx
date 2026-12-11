import i18n from '@dhis2/d2-i18n'
import { IconSearch16, Input, Popover } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useCallback, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addLayer, editLayer } from '../../../actions/layers.js'
import { EXTERNAL_LAYER } from '../../../constants/layers.js'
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
import LayerList from './LayerList.jsx'
import LayerSourceDetails from './LayerSourceDetails.jsx'
import LayerSourceList from './LayerSourceList.jsx'
import LayerSourceSort from './LayerSourceSort.jsx'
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
    const dialogRef = useRef(null)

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
        dialogRef.current = node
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

    const onShowInfo = (layer, { button, item }) => {
        const id = getLayerSourceId(layer)
        if (info?.id === id) {
            setInfo(null)
            return
        }
        const buttonBox = button.getBoundingClientRect()
        const itemBox = item.getBoundingClientRect()
        const catalog = dialogRef.current.getBoundingClientRect()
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

    const onSearchChange = ({ value }) => {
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
                <div {...dialogProps} className={styles.dialog}>
                    <LayerList
                        layers={groupedLayerSources}
                        isSplitView={isSplitView}
                        onLayerSelect={onLayerSelect}
                    />
                </div>
            ) : (
                <div
                    {...dialogProps}
                    className={cx(styles.dialog, styles.catalog)}
                >
                    {pinned.length > 0 && (
                        <LayerList
                            layers={pinned}
                            highlightedLayerId={toggledId}
                            infoLayerId={info?.id}
                            onLayerSelect={onLayerSelect}
                            onReorder={movePin}
                            // The details would stay at the tile's old place
                            onReorderStart={() => setInfo(null)}
                            onShowInfo={onShowInfo}
                            onUnpin={onTogglePin}
                        />
                    )}
                    <div className={styles.listHeader}>
                        {unpinned.length > 0 && (
                            <>
                                <div className={styles.search}>
                                    <Input
                                        dense
                                        clearable
                                        initialFocus
                                        prefixIcon={<IconSearch16 />}
                                        ariaLabel={i18n.t('Search layers')}
                                        placeholder={i18n.t(
                                            'Search {{count}} layer',
                                            {
                                                count: unpinned.length,
                                                defaultValue_plural:
                                                    'Search {{count}} layers',
                                            }
                                        )}
                                        value={search}
                                        onChange={onSearchChange}
                                        dataTest="addlayersearch"
                                    />
                                </div>
                                <LayerSourceSort
                                    sortBy={sortBy}
                                    onChange={onSortByChange}
                                />
                            </>
                        )}
                        <ManageLayerSourcesButton onClick={onManageClick} />
                    </div>
                    {unpinned.length > 0 && (
                        <LayerSourceList
                            layers={matchingLayerSources}
                            highlightedLayerId={toggledId}
                            infoLayerId={info?.id}
                            onLayerSelect={onLayerSelect}
                            onPin={onTogglePin}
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
    sortBy: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    onManaging: PropTypes.func.isRequired,
    onSortChange: PropTypes.func.isRequired,
    anchorEl: PropTypes.object,
}

export default AddLayerPopover
