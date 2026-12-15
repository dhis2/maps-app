import {
    HoverMenuDropdown,
    HoverMenuList,
    HoverMenuListItem,
} from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
    closeDataTable,
    setActiveDataTableLayer,
} from '../../actions/dataTable.js'
import {
    getActiveDataTableLayerId,
    getDataTableLayers,
    isDataTableOpen,
} from '../../util/dataTable.js'

const ViewMenu = () => {
    const dispatch = useDispatch()
    const dataTable = useSelector((state) => state.dataTable)
    const mapViews = useSelector((state) => state.map.mapViews)
    const isOpen = isDataTableOpen(dataTable)
    const tableLayers = getDataTableLayers(mapViews)

    // Reopens the last table shown, else the top layer's in the layers panel
    const onToggleDataTable = () =>
        dispatch(
            isOpen
                ? closeDataTable()
                : setActiveDataTableLayer(
                      getActiveDataTableLayerId(dataTable) ??
                          tableLayers.at(-1).id
                  )
        )

    return (
        <HoverMenuDropdown label={i18n.t('View')} dataTest="view-menu">
            <HoverMenuList dense>
                <HoverMenuListItem
                    label={
                        isOpen
                            ? i18n.t('Hide data table')
                            : i18n.t('Show data table')
                    }
                    disabled={!isOpen && !tableLayers.length}
                    onClick={onToggleDataTable}
                    dataTest="view-menu-toggle-data-table"
                />
            </HoverMenuList>
        </HoverMenuDropdown>
    )
}

export default ViewMenu
