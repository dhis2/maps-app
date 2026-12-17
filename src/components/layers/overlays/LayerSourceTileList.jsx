import i18n from '@dhis2/d2-i18n'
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
import React, { useEffect, useRef, useState } from 'react'
import { THEMATIC_LAYER } from '../../../constants/layers.js'
import {
    getLayerSourceId,
    getLayerSourceLabel,
} from '../../../util/layerSources.js'
import LayerSourceTile from './LayerSourceTile.jsx'
import styles from './styles/LayerSourceTileList.module.css'

// Enter adds the layer, as on every other tile and row
const KEYBOARD_CODES = {
    start: ['Space'],
    cancel: ['Escape'],
    end: ['Space'],
}

// Space only moves the tile: some browsers click a button when Space is released
const preventSpaceClick = (event) => {
    if (event.code === 'Space') {
        event.preventDefault()
    }
}

// Only the click that ends the current press
const ignoreNextClick = () => {
    const ignore = (event) => event.stopPropagation()
    document.addEventListener('click', ignore, { capture: true, once: true })
    document.addEventListener(
        'pointerup',
        () =>
            setTimeout(() =>
                document.removeEventListener('click', ignore, true)
            ),
        { capture: true, once: true }
    )
}

const getMoveAccessibility = (ids, labels) => {
    const name = (id) => labels[ids.indexOf(id)]
    const place = (id) => ids.indexOf(id) + 1
    const total = ids.length
    return {
        screenReaderInstructions: {
            draggable: i18n.t(
                'Press Enter to add this layer, or Space to move it. While moving, use the arrow keys to choose its place, Space to drop it, or Escape to cancel.'
            ),
        },
        announcements: {
            onDragStart: ({ active }) =>
                i18n.t('Moving {{name}}.', { name: name(active.id) }),
            onDragOver: ({ active, over }) =>
                over &&
                i18n.t('{{name}} is at place {{position}} of {{total}}.', {
                    name: name(active.id),
                    position: place(over.id),
                    total,
                }),
            onDragEnd: ({ active, over }) =>
                over &&
                i18n.t(
                    '{{name}} was dropped at place {{position}} of {{total}}.',
                    {
                        name: name(active.id),
                        position: place(over.id),
                        total,
                    }
                ),
            onDragCancel: ({ active }) =>
                i18n.t('Moving {{name}} was cancelled.', {
                    name: name(active.id),
                }),
        },
    }
}

const SortableLayerSourceTile = ({ id, ...tileProps }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        // Keep the tile being dragged above its siblings
        zIndex: isDragging ? 1 : undefined,
    }

    return (
        <div ref={setNodeRef} style={style} className={styles.sortable}>
            <LayerSourceTile
                {...tileProps}
                dragHandle={{
                    ref: setActivatorNodeRef,
                    props: {
                        ...attributes,
                        ...listeners,
                        onKeyUp: preventSpaceClick,
                    },
                }}
            />
        </div>
    )
}

SortableLayerSourceTile.propTypes = {
    id: PropTypes.string.isRequired,
}

const LayerSourceTileList = ({
    layers,
    highlightedLayerId,
    infoLayerId,
    isSplitView,
    onLayerSelect,
    onReorder,
    onReorderStart,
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
            keyboardCodes: KEYBOARD_CODES,
        })
    )

    const [isReordering, setIsReordering] = useState(false)
    const isPointerMoveRef = useRef(false)

    // dnd-kit cancels mouse and touch moves on Escape without marking the key as used,
    // which would also close the popover
    useEffect(() => {
        if (!isReordering) {
            return
        }
        const markEscapeUsed = (event) => {
            if (event.key !== 'Escape') {
                return
            }
            event.preventDefault()
            // Releasing the mouse over the tile would add its layer
            if (isPointerMoveRef.current) {
                ignoreNextClick()
            }
        }
        document.addEventListener('keydown', markEscapeUsed, true)
        return () =>
            document.removeEventListener('keydown', markEscapeUsed, true)
    }, [isReordering])

    const displayedLayers = isSplitView
        ? layers.filter((layer) => layer.layer === THEMATIC_LAYER)
        : layers

    const onDragStart = ({ activatorEvent }) => {
        isPointerMoveRef.current = !(activatorEvent instanceof KeyboardEvent)
        setIsReordering(true)
        onReorderStart?.()
    }

    const onDragEnd = ({ active, over }) => {
        setIsReordering(false)
        if (over && active.id !== over.id) {
            onReorder(active.id, over.id)
        }
    }

    const ids = displayedLayers.map(getLayerSourceId)
    const TileComponent = onReorder ? SortableLayerSourceTile : LayerSourceTile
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
                    accessibility={getMoveAccessibility(
                        ids,
                        displayedLayers.map(getLayerSourceLabel)
                    )}
                    onDragStart={onDragStart}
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

LayerSourceTileList.propTypes = {
    layers: PropTypes.array.isRequired,
    onLayerSelect: PropTypes.func.isRequired,
    highlightedLayerId: PropTypes.string,
    infoLayerId: PropTypes.string,
    isSplitView: PropTypes.bool,
    onReorder: PropTypes.func,
    onReorderStart: PropTypes.func,
    onShowInfo: PropTypes.func,
    onUnpin: PropTypes.func,
}

export default LayerSourceTileList
