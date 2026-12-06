import i18n from '@dhis2/d2-i18n'
import { IconTable24 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { useSelector } from 'react-redux'
import {
    getActiveDataTableLayerId,
    hasActiveDataTableFilters,
    hasDataTableData,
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

const DataTableToggleButton = ({ layer, toggleDataTable, hasError }) => {
    const dataTable = useSelector((state) => state.dataTable)
    const isPanelOpen = isDataTableOpen(dataTable)
    const isOpen = isPanelOpen && dataTable.openIds.includes(layer.id)
    const isShown =
        isPanelOpen && getActiveDataTableLayerId(dataTable) === layer.id
    // Table filters also hide features on the map, so the card shows them
    const isFiltered = hasActiveDataTableFilters({
        dataFilters: layer.dataFilters,
    })

    // A shown table can always be hidden, even if the layer lost its data
    const disabled = !isShown && (hasError || !hasDataTableData(layer))
    const label = getLabel(isShown, isFiltered)

    return (
        <IconButton
            tooltip={label}
            ariaLabel={label}
            onClick={toggleDataTable}
            disabled={disabled}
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
    hasError: PropTypes.bool,
}

export default DataTableToggleButton
