import i18n from '@dhis2/d2-i18n'
import { IconTable24 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { useSelector } from 'react-redux'
import {
    getActiveDataTableLayerId,
    hasActiveDataTableFilters,
    isDataTableOpen,
} from '../../../util/dataTable.js'
import { IconButton } from '../../core/index.js'
import styles from './styles/LayerToolbar.module.css'

const getLabel = (isShown, isFiltered) => {
    if (isFiltered) {
        return isShown
            ? i18n.t('Hide data table (filtered)')
            : i18n.t('Show data table (filtered)')
    }
    return isShown ? i18n.t('Hide data table') : i18n.t('Show data table')
}

// Never disabled: an empty, loading or failed layer's table says why it has no rows
const DataTableToggleButton = ({ layer, toggleDataTable }) => {
    const dataTable = useSelector((state) => state.dataTable)
    const isPanelOpen = isDataTableOpen(dataTable)
    const isOpen = isPanelOpen && dataTable.openIds.includes(layer.id)
    const isShown =
        isPanelOpen && getActiveDataTableLayerId(dataTable) === layer.id
    // Table filters also hide features on the map, so the card shows them
    const isFiltered = hasActiveDataTableFilters({
        dataFilters: layer.dataFilters,
    })

    const label = getLabel(isShown, isFiltered)

    return (
        <IconButton
            tooltip={label}
            ariaLabel={label}
            onClick={toggleDataTable}
            active={isOpen}
            className={isFiltered ? styles.filteredTableButton : undefined}
            dataTest="layer-data-table-button"
        >
            <IconTable24 />
        </IconButton>
    )
}

DataTableToggleButton.propTypes = {
    layer: PropTypes.object.isRequired,
    toggleDataTable: PropTypes.func.isRequired,
}

export default DataTableToggleButton
