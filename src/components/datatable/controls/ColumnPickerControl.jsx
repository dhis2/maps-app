import i18n from '@dhis2/d2-i18n'
import { IconLayoutColumns16 } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { setDataTableColumnConfig } from '../../../actions/dataTable.js'
import {
    getColumnConfig,
    getSelectedColumnKeys,
} from '../../../util/tableColumns.js'
import ColumnsModal from '../ColumnsModal.jsx'
import ToolbarIconButton from './ToolbarIconButton.jsx'

const EMPTY_HEADERS = []

const ColumnPickerControl = ({ layerId, allHeaders, columnConfig }) => {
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
        setIsOpen(false)
    }

    return (
        <>
            <ToolbarIconButton
                tooltip={i18n.t('Configure columns')}
                ariaLabel={i18n.t('Configure columns')}
                dataTest="data-table-column-picker-button"
                disabled={!headers.length}
                onClick={() => setIsOpen(true)}
            >
                <IconLayoutColumns16 />
            </ToolbarIconButton>
            {isOpen && (
                <ColumnsModal
                    headers={headers}
                    selectedKeys={getSelectedColumnKeys(headers, columnConfig)}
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
        orderedKeys: PropTypes.arrayOf(PropTypes.string),
        visibleKeys: PropTypes.arrayOf(PropTypes.string),
    }),
}

export default ColumnPickerControl
