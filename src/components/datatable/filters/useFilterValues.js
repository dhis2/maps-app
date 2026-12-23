import { useMemo } from 'react'
import { RENDERER_ICON, TYPE_NUMBER } from '../../../constants/dataTable.js'
import useOptionSet from '../../../hooks/useOptionSet.js'
import { isNamedValueColumn } from '../../../util/dataTable.js'
import {
    countColumnValues,
    getIconLabel,
    getRowsForColumn,
} from '../../../util/filterValues.js'
import { formatCellText } from '../../../util/tableCells.js'

// The open column's values, labelled as its cells, counted once when its popover opens:
// over all rows (to apply a condition on names) and over the rows the other filters keep
const useFilterValues = ({
    header,
    rows,
    filters,
    orgUnitIdToName,
    keyAnalysisDigitGroupSeparator,
    sortField,
    sortDirection,
    legendItems,
}) => {
    const { optionSet } = useOptionSet(header.optionSet)
    const sorting = useMemo(
        () => ({ sortField, sortDirection, idToName: orgUnitIdToName }),
        [sortField, sortDirection, orgUnitIdToName]
    )
    const matchOnLabel = isNamedValueColumn(header)

    const getLabel = useMemo(() => {
        const { renderer, type } = header
        return (value, row) => {
            if (renderer === RENDERER_ICON) {
                return getIconLabel(value, row.legend)
            }
            return formatCellText(
                type === TYPE_NUMBER ? Number(value) : value,
                {
                    renderer,
                    type,
                    orgUnitIdToName,
                    keyAnalysisDigitGroupSeparator,
                }
            )
        }
    }, [header, orgUnitIdToName, keyAnalysisDigitGroupSeparator])
    // An option set column lists its values in its options' order once its option set has loaded
    const options =
        optionSet && optionSet.id === header.optionSet
            ? optionSet.options
            : undefined

    const allValues = useMemo(
        () =>
            countColumnValues(rows, {
                header,
                getLabel,
                byLabel: matchOnLabel,
                sorting,
                legendItems,
                options,
            }),
        [rows, header, getLabel, matchOnLabel, sorting, legendItems, options]
    )

    const values = useMemo(
        () =>
            countColumnValues(getRowsForColumn(rows, filters, header.dataKey), {
                header,
                getLabel,
                byLabel: matchOnLabel,
                sorting,
                legendItems,
                options,
            }),
        [
            rows,
            filters,
            header,
            getLabel,
            matchOnLabel,
            sorting,
            legendItems,
            options,
        ]
    )

    return { allValues, values, matchOnLabel, getLabel }
}

export default useFilterValues
