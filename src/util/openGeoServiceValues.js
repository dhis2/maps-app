import { columnMeanings, isMappableTable } from 'open-geo-service'

// Values per org unit, like those Earth Engine computes, read from the table GeoService computed
// from a raster ahead of time. A table has no fixed schema, so its columns are found by what its
// STAC collection says they are, not by their names.

// A class's share is shown as Earth Engine shows a class: as the percentage of the org unit
export const CLASS_AGGREGATION = 'percentage'

// The table holding a raster's values per feature: the first table computed from it that can be
// drawn over the features it reports on, or null when there is none
export const fetchValueTable = async (service, collection) => {
    const tables = await service.tables(collection)
    return tables.find(isMappableTable) ?? null
}

// The first day of a step named as the package names it: `2025`, `2026-03` or a date
export const getPeriodStart = (step) => {
    const name = String(step)
    if (/^\d{4}$/.test(name)) {
        return `${name}-01-01`
    }
    if (/^\d{4}-\d{2}$/.test(name)) {
        return `${name}-01`
    }
    return name.slice(0, 10)
}

// The class column is the key column whose values are the raster's class codes; the reducer
// column, the other key column a reader picks a value of
const getColumns = (table, classes) => {
    const meanings = columnMeanings(table)
    const dimensions = table['cube:dimensions'] || {}
    const codes = new Set(classes.map(({ value }) => String(value)))
    const classColumn = codes.size
        ? meanings.choices.find((name) =>
              (dimensions[name]?.values || []).every((value) =>
                  codes.has(String(value))
              )
          )
        : undefined
    const reducerColumn = meanings.choices.find((name) => name !== classColumn)
    return { meanings, classColumn, reducerColumn }
}

/**
 * Each org unit's values in one period, keyed by org unit id as the Earth Engine layer keys its
 * aggregations: by reducer (`{ mean: 21.3 }`), or for a categorical raster by class code, as a
 * percentage (`{ 10: 42.5, 50: 3.1 }`). `period` is the step chosen on the raster's time axis,
 * or undefined for a raster without one.
 */
export const getOrgUnitValues = ({ table, rows, period, classes = [] }) => {
    const { meanings, classColumn, reducerColumn } = getColumns(table, classes)
    const [valueColumn] = meanings.values
    const start =
        period !== undefined && meanings.period_start
            ? getPeriodStart(period)
            : null
    const values = {}
    const reducers = new Set()

    for (const row of rows) {
        const value = row[valueColumn]
        if (
            value === null ||
            value === undefined ||
            (start && String(row[meanings.period_start]).slice(0, 10) !== start)
        ) {
            continue
        }
        const reducer = reducerColumn ? String(row[reducerColumn]) : 'value'
        const orgUnit = (values[String(row[meanings.feature_id])] ??= {})
        if (classColumn) {
            // A class table can hold other reducers, such as the majority class
            if (reducer === 'share') {
                orgUnit[String(row[classColumn])] = Number(value) * 100
            }
        } else {
            orgUnit[reducer] = Number(value)
            reducers.add(reducer)
        }
    }

    return {
        values,
        aggregationType: classColumn ? CLASS_AGGREGATION : [...reducers].sort(),
    }
}

/**
 * Values for the facilities the table does not hold, sampled from the raster in the browser: the
 * value of the cell each point falls in, the rule GeoService applies to a point, so it is the
 * value for every reducer. Mutates and returns `values`.
 */
export const addPointValues = async ({
    service,
    collection,
    states,
    features,
    values,
    aggregationType,
}) => {
    const missing = features.filter(
        (f) => f.geometry?.type === 'Point' && !values[f.id]
    )
    if (!missing.length || !Array.isArray(aggregationType)) {
        return values
    }
    const sampled = await service.valuesAt(
        collection,
        missing.map((f) => f.geometry.coordinates),
        states
    )
    missing.forEach((feature, i) => {
        if (sampled[i] !== null) {
            values[feature.id] = Object.fromEntries(
                aggregationType.map((type) => [type, sampled[i]])
            )
        }
    })
    return values
}
