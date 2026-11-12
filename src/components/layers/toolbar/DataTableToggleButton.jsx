import i18n from '@dhis2/d2-i18n'
import { IconTable24 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { useSelector } from 'react-redux'
import {
    getActiveDataTableLayerId,
    hasDataTableData,
    isDataTableOpen,
} from '../../../util/dataTable.js'
import { IconButton } from '../../core/index.js'

const DataTableToggleButton = ({ layer, toggleDataTable, hasError }) => {
    const dataTable = useSelector((state) => state.dataTable)
    const isPanelOpen = isDataTableOpen(dataTable)
    const isOpen = isPanelOpen && dataTable.openIds.includes(layer.id)
    const isShown =
        isPanelOpen && getActiveDataTableLayerId(dataTable) === layer.id

    // A shown table can always be hidden, even if the layer lost its data
    const disabled = hasError || (!hasDataTableData(layer) && !isShown)
    const label = isShown
        ? i18n.t('Hide data table')
        : i18n.t('Show data table')

    return (
        <IconButton
            tooltip={label}
            ariaLabel={label}
            onClick={toggleDataTable}
            disabled={disabled}
            active={isOpen}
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
