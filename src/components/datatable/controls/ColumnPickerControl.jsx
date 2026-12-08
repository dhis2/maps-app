import i18n from '@dhis2/d2-i18n'
import { Button } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { clearDataFilter } from '../../../actions/dataFilters.js'
import { setDataTableColumnConfig } from '../../../actions/dataTable.js'
import {
    getColumnConfig,
    getFilteredOrSortedKeys,
    getSelectedColumnKeys,
} from '../../../util/tableColumns.js'
import ColumnsModal from '../ColumnsModal.jsx'

const EMPTY_HEADERS = []

const ColumnPickerControl = ({
    layerId,
    allHeaders,
    columnConfig,
    dataFilters,
    dataTableSort,
}) => {
    const dispatch = useDispatch()
    const [isOpen, setIsOpen] = useState(false)
    const headers = allHeaders ?? EMPTY_HEADERS

    const onApply = (selectedKeys) => {
        dispatch(
            setDataTableColumnConfig(
                layerId,
                getColumnConfig(headers, selectedKeys)
            )
        )
        // A hidden column's filter would still hide rows and map features
        const selected = new Set(selectedKeys)
        Object.keys(dataFilters ?? {})
            .filter((key) => !selected.has(key))
            .forEach((key) => dispatch(clearDataFilter(layerId, key)))
        setIsOpen(false)
    }

    return (
        <>
            <Button
                small
                secondary
                dataTest="data-table-column-picker-button"
                disabled={!headers.length}
                onClick={() => setIsOpen(true)}
            >
                {i18n.t('Columns')}
            </Button>
            {isOpen && (
                <ColumnsModal
                    headers={headers}
                    selectedKeys={getSelectedColumnKeys(
                        headers,
                        columnConfig,
                        getFilteredOrSortedKeys({ dataFilters, dataTableSort })
                    )}
                    onApply={onApply}
                    onClose={() => setIsOpen(false)}
                />
            )}
        </>
    )
}

ColumnPickerControl.propTypes = {
    layerId: PropTypes.string.isRequired,
    allHeaders: PropTypes.arrayOf(
        PropTypes.shape({
            dataKey: PropTypes.string,
            name: PropTypes.string,
        })
    ),
    columnConfig: PropTypes.shape({
        hiddenKeys: PropTypes.arrayOf(PropTypes.string),
        orderedKeys: PropTypes.arrayOf(PropTypes.string),
        shownKeys: PropTypes.arrayOf(PropTypes.string),
    }),
    dataFilters: PropTypes.object,
    dataTableSort: PropTypes.shape({
        sortField: PropTypes.string,
    }),
}

export default ColumnPickerControl
