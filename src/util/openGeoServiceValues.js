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

// The reducers a table can hold, as GeoService names them: how the values within a feature were
// combined, or for a class, its share of the feature or the feature's majority class
const REDUCERS = new Set([
    'mean',
    'sum',
    'min',
    'max',
    'median',
    'stdDev',
    'variance',
    'count',
    'share',
    'majority',
])

// What each of a table's key columns a reader picks a value of is: the class column holds the
// raster's class codes; a column named as one of the raster's own axes (a month, a sex) is that
// axis; the reducer column holds reducer names. Any other is fixed at its first value, so no
// two rows give an org unit the same value.
const getColumns = (table, classes, dimensions) => {
    const meanings = columnMeanings(table)
    const cube = table['cube:dimensions'] || {}
    const valuesOf = (name) => (cube[name]?.values || []).map(String)
    const codes = new Set(classes.map(({ value }) => String(value)))
    const axes = new Set(
        dimensions.filter((dim) => !dim.isTemporal).map((dim) => dim.key)
    )
    const classColumn = codes.size
        ? meanings.choices.find((name) =>
              valuesOf(name).every((value) => codes.has(value))
          )
        : undefined
    const axisColumns = meanings.choices.filter((name) => axes.has(name))
    const rest = meanings.choices.filter(
        (name) => name !== classColumn && !axes.has(name)
    )
    const reducerColumn = rest.find(
        (name) =>
            valuesOf(name).length &&
            valuesOf(name).every((value) => REDUCERS.has(value))
    )
    const fixed = Object.fromEntries(
        rest
            .filter((name) => name !== reducerColumn && valuesOf(name).length)
            .map((name) => [name, valuesOf(name)[0]])
    )
    return { meanings, classColumn, reducerColumn, axisColumns, fixed }
}

/**
 * Each org unit's values in the slice of the raster shown, keyed by org unit id as the Earth
 * Engine layer keys its aggregations: by reducer (`{ mean: 21.3 }`), or for a categorical raster
 * by class code, as a percentage (`{ 10: 42.5, 50: 3.1 }`). `dimensions` and `selection` are the
 * raster's axes and the step shown on each: the period, and any other axis the table also has.
 */
export const getOrgUnitValues = ({
    table,
    rows,
    dimensions = [],
    selection = {},
    classes = [],
}) => {
    const { meanings, classColumn, reducerColumn, axisColumns, fixed } =
        getColumns(table, classes, dimensions)
    const [valueColumn] = meanings.values
    const time = dimensions.find((dim) => dim.isTemporal)
    const start =
        time && meanings.period_start
            ? getPeriodStart(selection[time.key])
            : null
    const picked = {
        ...fixed,
        ...Object.fromEntries(
            axisColumns.map((name) => [name, String(selection[name])])
        ),
    }
    const values = {}
    const reducers = new Set()

    for (const row of rows) {
        const value = row[valueColumn]
        if (
            value === null ||
            value === undefined ||
            (start &&
                String(row[meanings.period_start]).slice(0, 10) !== start) ||
            Object.entries(picked).some(
                ([name, chosen]) => String(row[name]) !== chosen
            )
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
