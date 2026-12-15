import i18n from '@dhis2/d2-i18n'
import {
    IconCheckmark16,
    IconChevronDown24,
    IconChevronUp24,
    Menu,
    MenuItem,
    Popover,
} from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { setActiveDataTableLayer } from '../../../actions/dataTable.js'
import useKeyDown from '../../../hooks/useKeyDown.js'
import styles from './styles/LayerSelectorControl.module.css'

// Looks like the selector bar of the Data Entry and Capture apps
const LayerSelectorControl = ({ layers, activeLayerId }) => {
    const dispatch = useDispatch()
    const anchorRef = useRef()
    const [isOpen, setIsOpen] = useState(false)
    const activeName = layers.find(({ id }) => id === activeLayerId)?.name

    useKeyDown('Escape', () => setIsOpen(false))

    const content = (
        <>
            <span className={styles.label}>{i18n.t('Layer')}</span>
            <span className={styles.value}>{activeName}</span>
        </>
    )

    if (layers.length < 2) {
        return (
            <div
                className={styles.layerSelector}
                data-test="data-table-layer-selector"
            >
                {content}
            </div>
        )
    }

    return (
        <>
            <button
                type="button"
                ref={anchorRef}
                className={cx(styles.layerSelector, styles.openable)}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                data-test="data-table-layer-selector"
                onClick={() => setIsOpen((open) => !open)}
            >
                {content}
                <span className={styles.toggleIcon}>
                    {isOpen ? <IconChevronUp24 /> : <IconChevronDown24 />}
                </span>
            </button>
            {isOpen && (
                <Popover
                    reference={anchorRef}
                    arrow={false}
                    placement="bottom-start"
                    onClickOutside={() => setIsOpen(false)}
                >
                    <div className={styles.menu}>
                        <Menu dense dataTest="data-table-layer-menu">
                            {/* Top layer first, as in the layers panel */}
                            {[...layers].reverse().map(({ id, name }) => (
                                <MenuItem
                                    key={id}
                                    label={name}
                                    icon={
                                        id === activeLayerId ? (
                                            <IconCheckmark16 />
                                        ) : (
                                            <span className={styles.noIcon} />
                                        )
                                    }
                                    onClick={() => {
                                        setIsOpen(false)
                                        dispatch(setActiveDataTableLayer(id))
                                    }}
                                />
                            ))}
                        </Menu>
                    </div>
                </Popover>
            )}
        </>
    )
}

LayerSelectorControl.propTypes = {
    activeLayerId: PropTypes.string.isRequired,
    layers: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            name: PropTypes.string,
        })
    ).isRequired,
}

export default LayerSelectorControl
