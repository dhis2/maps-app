import i18n from '@dhis2/d2-i18n'
import { IconAdd16 } from '@dhis2/ui'
import cx from 'classnames'
import React, { useState, useRef } from 'react'
import { SORT_BY_TYPE } from '../../../util/layerSources.js'
import ManageLayerSourcesModal from '../../layerSources/ManageLayerSourcesModal.jsx'
import AddLayerPopover from './AddLayerPopover.jsx'
import styles from './styles/AddLayerButton.module.css'

const AddLayerButton = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [isManaging, setIsManaging] = useState(false)
    // Kept while the app is open, as the popover closes after each layer
    const [sortBy, setSortBy] = useState(SORT_BY_TYPE)
    const buttonRef = useRef()
    const toggleRef = useRef()

    const toggleDialog = () => setIsOpen(!isOpen)

    // The Manage dialog takes Escape and outside clicks while it is open
    const closePopover = ({ restoreFocus } = {}) => {
        if (isManaging) {
            return
        }
        setIsOpen(false)
        if (restoreFocus) {
            toggleRef.current.focus()
        }
    }

    const onManaging = () => setIsManaging(true)

    return (
        <>
            <div className={styles.container} ref={buttonRef}>
                <button
                    ref={toggleRef}
                    className={cx(styles.button, { [styles.open]: isOpen })}
                    onClick={toggleDialog}
                    aria-expanded={isOpen}
                    aria-haspopup="dialog"
                    data-test="add-layer-button"
                >
                    <span className={styles.content}>
                        <IconAdd16 />
                        <span>{i18n.t('Add layer')}</span>
                    </span>
                </button>
            </div>
            {isOpen && (
                <AddLayerPopover
                    anchorEl={buttonRef}
                    sortBy={sortBy}
                    onClose={closePopover}
                    onManaging={onManaging}
                    onSortChange={setSortBy}
                />
            )}
            {isManaging && (
                <ManageLayerSourcesModal onClose={() => setIsManaging(false)} />
            )}
        </>
    )
}

export default AddLayerButton
