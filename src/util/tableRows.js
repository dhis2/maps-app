import { getPeriodDataKey } from '../constants/dataTable.js'
import { GEOJSON_URL_LAYER } from '../constants/layers.js'

export const ERROR_NO_VALID_DATA = 'NO_VALID_DATA'

// An org unit's value in each period, keyed as the table's period columns, so the map filters them too
export const getPeriodValues = (valuesByPeriod, periods, orgUnitId) =>
    Object.fromEntries(
        (periods ?? []).map((period) => [
            getPeriodDataKey(period.id),
            valuesByPeriod?.[period.id]?.[orgUnitId]?.rawValue ?? null,
        ])
    )

export const buildTableData = (
    layerType,
    {
        data,
        dataWithoutCoords,
        serverCluster,
        aggregations,
        isMultiPeriodThematic,
        isTimelineThematic,
        valuesByPeriod,
        externalPeriod,
        periods,
    }
) => {
    if (serverCluster) {
        return { data: [] }
    }

    const allData = dataWithoutCoords?.length
        ? [...(data || []), ...dataWithoutCoords]
        : data

    if (!allData?.length) {
        return { errorCode: ERROR_NO_VALID_DATA }
    }

    if (layerType === GEOJSON_URL_LAYER) {
        return {
            data: allData.map((d, index) => ({
                ...d.properties,
                // Row-order tie-breaker for compareRows when no sortField is set
                index,
            })),
        }
    }

    const rows = allData
        .filter((d) => !d.properties.hasAdditionalGeometry)
        .map((d, index) => {
            const properties = d.properties || d

            if (!isMultiPeriodThematic) {
                return {
                    ...properties,
                    ...aggregations[d.id],
                    // Row-order tie-breaker for compareRows when no sortField is set
                    index,
                }
            }

            const orgUnitId = properties.id
            const currentPeriodItem = isTimelineThematic
                ? valuesByPeriod?.[externalPeriod?.id]?.[orgUnitId]
                : null
            const periodValues = getPeriodValues(
                valuesByPeriod,
                periods,
                orgUnitId
            )

            return {
                ...properties,
                ...(currentPeriodItem && {
                    rawValue: currentPeriodItem.rawValue,
                    color: currentPeriodItem.color,
                    legend: currentPeriodItem.legend,
                    range: currentPeriodItem.range,
                }),
                ...periodValues,
                ...aggregations[d.id],
                index,
            }
        })

    return { data: rows }
}
