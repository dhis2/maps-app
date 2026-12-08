import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { restrictToParentElement } from '@dnd-kit/modifiers'
import {
    SortableContext,
    rectSortingStrategy,
    sortableKeyboardCoordinates,
    useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { THEMATIC_LAYER } from '../../../constants/layers.js'
import { getLayerSourceId } from '../../../util/layerSources.js'
import Layer from './Layer.jsx'
import styles from './styles/LayerList.module.css'

const SortableLayer = ({ id, ...layerProps }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    // Keys pressed on the tile's buttons then press the button, not move the tile
    const setRef = (node) => {
        setNodeRef(node)
        setActivatorNodeRef(node)
    }

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        // Keep the tile being dragged above its siblings
        zIndex: isDragging ? 1 : undefined,
    }

    return (
        <div
            ref={setRef}
            style={style}
            className={styles.sortable}
            {...attributes}
            {...listeners}
        >
            <Layer {...layerProps} />
        </div>
    )
}

SortableLayer.propTypes = {
    id: PropTypes.string.isRequired,
}

const LayerList = ({
    layers,
    highlightedLayerId,
    infoLayerId,
    isSplitView,
    onLayerSelect,
    onReorder,
    onShowInfo,
    onUnpin,
}) => {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            // Require a small movement so a click on a tile isn't a drag
            activationConstraint: { distance: 5 },
        }),
        useSensor(TouchSensor, {
            activationConstraint: { delay: 250, tolerance: 5 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    const [isReordering, setIsReordering] = useState(false)

    const displayedLayers = isSplitView
        ? layers.filter((layer) => layer.layer === THEMATIC_LAYER)
        : layers

    const onDragEnd = ({ active, over }) => {
        setIsReordering(false)
        if (over && active.id !== over.id) {
            onReorder(active.id, over.id)
        }
    }

    const ids = displayedLayers.map(getLayerSourceId)
    const TileComponent = onReorder ? SortableLayer : Layer
    const list = (
        <div className={styles.list} data-test="addlayerlist">
            {displayedLayers.map((layer, index) => (
                <TileComponent
                    key={ids[index]}
                    id={ids[index]}
                    layer={layer}
                    isHighlighted={ids[index] === highlightedLayerId}
                    isInfoOpen={ids[index] === infoLayerId}
                    isReordering={isReordering}
                    onClick={onLayerSelect}
                    onShowInfo={onShowInfo}
                    onUnpin={onUnpin}
                />
            ))}
        </div>
    )

    return (
        <div className={styles.layerList}>
            {onReorder ? (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    // A tile dragged past the edges would make the list grow
                    modifiers={[restrictToParentElement]}
                    onDragStart={() => setIsReordering(true)}
                    onDragCancel={() => setIsReordering(false)}
                    onDragEnd={onDragEnd}
                >
                    <SortableContext items={ids} strategy={rectSortingStrategy}>
                        {list}
                    </SortableContext>
                </DndContext>
            ) : (
                list
            )}
        </div>
    )
}

LayerList.propTypes = {
    layers: PropTypes.array.isRequired,
    onLayerSelect: PropTypes.func.isRequired,
    highlightedLayerId: PropTypes.string,
    infoLayerId: PropTypes.string,
    isSplitView: PropTypes.bool,
    onReorder: PropTypes.func,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default LayerList
