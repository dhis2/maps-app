import {
    USER_ORG_UNIT,
    USER_ORG_UNIT_CHILDREN,
    USER_ORG_UNIT_GRANDCHILDREN,
} from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { uniqBy } from 'lodash/fp'
import { qualitativeColors } from '../constants/colors.js'
import {
    ICON_UNCLASSIFIED,
    ORG_UNIT_LEVEL_DATA_KEY,
    ORG_UNIT_DATA_KEY,
    ORG_UNIT_ID_DATA_KEY,
    ORG_UNIT_PATH_DATA_KEY,
} from '../constants/dataTable.js'
import {
    ORG_UNIT_COLOR,
    ORG_UNIT_RADIUS,
    ORG_UNIT_RADIUS_SMALL,
    STYLE_TYPE_COLOR,
    STYLE_TYPE_SYMBOL,
    NONE,
} from '../constants/layers.js'
import { getUniqueColor } from './colors.js'
import { toGeoJson } from './map.js'
import {
    FIRST_DATA_ELEMENT_QUERY,
    GEOFEATURES_QUERY,
    ORG_UNITS_COUNT_QUERY,
    ORG_UNITS_GROUPS_QUERY,
    ORG_UNITS_PATHS_QUERY,
    ORG_UNIT_PATH_DETAILS_QUERY,
} from './requests.js'

// Expands the user's org unit tree into USER_ORGUNIT keyword id lists.
export const getUserOrgUnitIdsByKeyword = (organisationUnits = []) => ({
    [USER_ORG_UNIT]: organisationUnits.map((ou) => ou.id),
    [USER_ORG_UNIT_CHILDREN]: organisationUnits.flatMap(
        (ou) => ou.children?.map((c) => c.id) ?? []
    ),
    [USER_ORG_UNIT_GRANDCHILDREN]: organisationUnits.flatMap(
        (ou) =>
            ou.children?.flatMap((c) => c.children?.map((g) => g.id) ?? []) ??
            []
    ),
})

const getGroupColor = (groups) => {
    const groupsWithoutColors = groups.filter((g) => !g.color)
    const colors = getUniqueColor(qualitativeColors)
    return (group) => {
        const index = groupsWithoutColors.findIndex((g) => g.id === group.id)
        return colors(index)
    }
}

// Default symbol 21-25 are coloured circles
const getGroupSymbol = (groups) => {
    const groupsWithoutSymbols = groups.filter((g) => !g.symbol)
    return (group) => {
        const index = groupsWithoutSymbols.findIndex((g) => g.id === group.id)
        return index < 5 ? `${21 + index}.png` : '25.png'
    }
}

export const parseGroupSet = ({ organisationUnitGroups: groups }) => {
    groups.sort((a, b) => a.name.localeCompare(b.name))

    const getColor = getGroupColor(groups)
    const getSymbol = getGroupSymbol(groups)

    return groups.map((group) => ({
        ...group,
        color: group.color || getColor(group),
        symbol: group.symbol || getSymbol(group),
    }))
}

export const ORG_UNITS_GROUP_SET_QUERY = {
    groupSets: {
        resource: 'organisationUnitGroupSets',
        id: ({ id }) => id,
        params: {
            fields: ['name,organisationUnitGroups[id,name,color,symbol]'],
        },
    },
}

export const ORG_UNIT_QUERY = {
    orgUnit: {
        resource: 'organisationUnits',
        id: ({ id }) => id,
        params: ({ nameProperty }) => ({
            fields: [`${nameProperty}~rename(name)`],
        }),
    },
}

export const getPointItems = (data) => data.filter((d) => d.ty === 1)

export const getPolygonItems = (data) => data.filter((d) => d.ty === 2)

export const getOrgUnitStyle = (dimensions, groupSet) =>
    groupSet?.organisationUnitGroups && dimensions?.[groupSet.id]
        ? groupSet.organisationUnitGroups.find(
              (g) => g.id === dimensions[groupSet.id]
          )
        : {}

export const getOrgUnitGroupLegendItems = (
    useColor,
    contextPath,
    groups = []
) =>
    groups.map(({ id, name, color = true, symbol }) =>
        useColor
            ? {
                  id,
                  name,
                  color,
              }
            : {
                  id,
                  name,
                  image: `${contextPath}/images/orgunitgroup/${symbol}`,
              }
    )

// The data table's Icon column shows the icon, or the dot of unclassified facilities
const getGroupStyleProperties = ({
    color,
    symbol,
    isUnclassified,
    hasAdditionalGeometry,
    useColor,
    unclassifiedLegend,
    unclassifiedName,
    baseUrl,
}) => {
    if (isUnclassified) {
        return {
            color: unclassifiedLegend.color,
            legend: unclassifiedName,
            ...(useColor ? {} : { icon: ICON_UNCLASSIFIED }),
        }
    }
    if (useColor && color) {
        return { color: hasAdditionalGeometry ? ORG_UNIT_COLOR : color }
    }
    if (symbol) {
        const iconUrl = `${baseUrl}/images/orgunitgroup/${symbol}`
        return { iconUrl, icon: iconUrl }
    }
    return {}
}

export const getStyledOrgUnits = ({
    features = [],
    groupSet = {},
    config: {
        organisationUnitColor = ORG_UNIT_COLOR,
        radiusLow = ORG_UNIT_RADIUS,
        unclassifiedLegend,
    },
    baseUrl,
    orgUnitLevels,
}) => {
    const {
        name,
        styleType = orgUnitLevels ? STYLE_TYPE_COLOR : STYLE_TYPE_SYMBOL,
        organisationUnitGroups = [],
    } = groupSet
    const isFacilityLayer = !orgUnitLevels
    let levelWeight
    let levelItems = []

    if (!isFacilityLayer) {
        const levels = uniqBy((f) => f.properties.level, features)
            .map((f) => f.properties.level)
            .sort()

        levelWeight = (level) =>
            Math.pow(levels.length - levels.indexOf(level), 1.2)

        levelItems = levels.map((level) => ({
            name: orgUnitLevels[level],
            color: organisationUnitColor,
            weight: levelWeight(level),
        }))
    }

    const useColor = styleType === STYLE_TYPE_COLOR
    const unclassifiedName = unclassifiedLegend?.name || i18n.t('Unclassified')

    const styledFeatures = features
        .map((f) => {
            const isPoint = f.geometry.type === 'Point'
            const { hasAdditionalGeometry } = f.properties
            const {
                name: groupName,
                color,
                symbol,
            } = getOrgUnitStyle(f.properties.dimensions, groupSet)
            const isUnclassified =
                !!groupSet.id && !color && !symbol && !!unclassifiedLegend
            let radius

            if (isPoint) {
                radius = hasAdditionalGeometry
                    ? ORG_UNIT_RADIUS_SMALL + 1
                    : radiusLow
            }

            const properties = {
                ...f.properties,
                radius,
                ...getGroupStyleProperties({
                    color,
                    symbol,
                    isUnclassified,
                    hasAdditionalGeometry,
                    useColor,
                    unclassifiedLegend,
                    unclassifiedName,
                    baseUrl,
                }),
            }

            // The data table's Legend column names the class as the layer card does
            if (groupName) {
                properties.group = groupName
                properties.legend = groupName
            }

            if (properties.level && levelWeight) {
                properties.weight = levelWeight(f.properties.level)
            }

            return {
                ...f,
                properties,
            }
        })
        .filter(
            (f) =>
                !groupSet.id || !!f.properties.iconUrl || !!f.properties.color
        )

    const groupItems = getOrgUnitGroupLegendItems(
        useColor,
        baseUrl,
        organisationUnitGroups
    )

    if (unclassifiedLegend && groupSet.id) {
        groupItems.push({
            name: unclassifiedName,
            color: unclassifiedLegend.color,
            isUnclassified: true,
            ...(isFacilityLayer && !useColor ? { radius: radiusLow } : {}),
        })
    }

    const facilityItems =
        isFacilityLayer && !groupSet.id
            ? [
                  {
                      name: i18n.t('Facility'),
                      color: organisationUnitColor,
                      radius: radiusLow,
                  },
              ]
            : []

    return {
        styledFeatures,
        legend: {
            unit: name,
            items: groupItems.length
                ? groupItems
                : [...levelItems, ...facilityItems],
        },
    }
}

// Converts "LEVEL-x" to newer "LEVEL-uid" format
export const translateOrgUnitLevels = (orgUnits, orgUnitLevels = []) => {
    const items = orgUnits?.items || []

    return items.map((item) => {
        const levelNumber = item.id.match(/^LEVEL-(\d)+$/)

        if (levelNumber) {
            const level = orgUnitLevels.find(
                (l) => l.level === Number(levelNumber[1])
            )

            if (level) {
                const { id, name } = level
                return { id: `LEVEL-${id}`, name }
            }
        }

        return item
    })
}

// Returns coordinate field from layer config
export const getCoordinateField = ({ orgUnitField, orgUnitFieldDisplayName }) =>
    orgUnitField && orgUnitField !== NONE
        ? { id: orgUnitField, name: orgUnitFieldDisplayName }
        : null

export const getMissingOrgUnitId = (feature) =>
    feature.properties?.id ?? feature.id

export const getOrgUnitsWithoutCoordsCount = async ({
    engine,
    orgUnitIds,
    userId,
    features = [],
}) => {
    if (!orgUnitIds.length) {
        return { count: 0, missingOrgUnits: [] }
    }

    try {
        const deResult = await engine.query(FIRST_DATA_ELEMENT_QUERY)
        const dataElementId = deResult?.dataElements?.dataElements?.[0]?.id
        if (!dataElementId) {
            return { error: true }
        }

        const countData = await engine.query(ORG_UNITS_COUNT_QUERY, {
            variables: { dataElementId, orgUnitIds, userId },
        })
        const allOuIds =
            countData?.orgUnitsCount?.metaData?.dimensions?.ou || []
        const metaItems = countData?.orgUnitsCount?.metaData?.items || {}

        const featureIds = new Set(features.map((f) => f.id))
        const missingOrgUnits = allOuIds
            .filter((id) => !featureIds.has(id))
            .map((id) => ({
                id,
                properties: { id, name: metaItems[id]?.name || id },
            }))

        return { count: missingOrgUnits.length, missingOrgUnits }
    } catch {
        return { error: true }
    }
}

export const OU_DETAILS_BATCH_SIZE = 100

// Batches an org unit query..
// TODO: surface partial failures to callers (orgUnitLoader.js, thematicLoader.js, eventLoader.js) instead of silently degrading.
const fetchInBatches = async (engine, ids, { query, buildVariables }) => {
    if (!ids.length) {
        return []
    }
    const batches = []
    for (let i = 0; i < ids.length; i += OU_DETAILS_BATCH_SIZE) {
        batches.push(ids.slice(i, i + OU_DETAILS_BATCH_SIZE))
    }
    const results = await Promise.allSettled(
        batches.map((batch) =>
            engine.query(query, { variables: buildVariables(batch) })
        )
    )
    return results
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)
}

export const fetchOrgUnitPaths = async (engine, ids) => {
    const results = await fetchInBatches(engine, ids, {
        query: ORG_UNITS_PATHS_QUERY,
        buildVariables: (batch) => ({ ids: batch.join(',') }),
    })
    return results.flatMap((r) => r.organisationUnits.organisationUnits ?? [])
}

export const buildKnownOrgUnitNames = (rows) => {
    const map = new Map()
    ;(rows ?? []).forEach((row) => {
        if (row?.id != null && row?.name != null) {
            map.set(row.id, row.name)
        }
        if (row?.parentId != null && row?.parentName != null) {
            map.set(row.parentId, row.parentName)
        }
    })
    return map
}

export const fetchOrgUnitPathDetails = async (engine, ids, nameProperty) => {
    const results = await fetchInBatches(engine, ids, {
        query: ORG_UNIT_PATH_DETAILS_QUERY,
        buildVariables: (batch) => ({ ids: batch, nameProperty }),
    })
    return results.reduce((acc, result) => {
        result.orgUnits.organisationUnits?.forEach((ou) => {
            acc[ou.id] = { name: ou.name, level: ou.level }
        })
        return acc
    }, {})
}

// Org units without coordinates aren't drawn: they get their group in the layer's group set,
// but not the legend, icon or color that drawing gives
export const attachGroupSetGroups = async (features, engine, groupSet) => {
    const groups = groupSet?.organisationUnitGroups
    if (!features?.length || !groups?.length) {
        return features
    }
    const groupNameById = new Map(groups.map(({ id, name }) => [id, name]))
    const results = await fetchInBatches(
        engine,
        features.map(getMissingOrgUnitId),
        {
            query: ORG_UNITS_GROUPS_QUERY,
            buildVariables: (batch) => ({ ids: batch.join(',') }),
        }
    )
    const groupByOuId = new Map(
        results
            .flatMap((r) => r.organisationUnits.organisationUnits ?? [])
            .map((ou) => [
                ou.id,
                ou.organisationUnitGroups
                    .map(({ id }) => groupNameById.get(id))
                    .find(Boolean),
            ])
    )
    return features.map((feature) => {
        const group = groupByOuId.get(getMissingOrgUnitId(feature))
        return group
            ? { ...feature, properties: { ...feature.properties, group } }
            : feature
    })
}

export const attachOrgUnitPaths = async (features, engine, getOuId) => {
    if (!features?.length) {
        return features
    }
    const distinctOuIds = [...new Set(features.map(getOuId).filter(Boolean))]
    const ouPaths = await fetchOrgUnitPaths(engine, distinctOuIds)
    const pathById = new Map(ouPaths.map((ou) => [ou.id, ou.path]))
    return features.map((feature) => {
        const ouId = getOuId(feature)
        const path = pathById.get(ouId) ?? null
        return {
            ...feature,
            properties: {
                ...feature.properties,
                [ORG_UNIT_ID_DATA_KEY]: ouId ?? null,
                [ORG_UNIT_PATH_DATA_KEY]: path,
                // The own id only, so showing it fetches one name, not every ancestor's
                [ORG_UNIT_DATA_KEY]: ouId ?? null,
                [ORG_UNIT_LEVEL_DATA_KEY]: path
                    ? path.split('/').filter(Boolean).length
                    : null,
            },
        }
    })
}

export const addGroupCountsToLegend = (legendItems, features, groupSet) => {
    legendItems.forEach((item) => (item.count = 0))
    const unclassifiedItem = legendItems.find((i) => !i.id)
    features.forEach((f) => {
        const groupId = f.properties?.dimensions?.[groupSet.id]
        const item =
            (groupId && legendItems.find((i) => i.id === groupId)) ??
            unclassifiedItem
        if (item) {
            item.count++
        }
    })
}

export const addLevelCountsToLegend = (
    legendItems,
    features,
    orgUnitLevels
) => {
    legendItems.forEach((item) => (item.count = 0))
    features.forEach((f) => {
        const levelInfo = orgUnitLevels.find(
            (l) => l.level === f.properties.level
        )
        const item =
            levelInfo &&
            legendItems.find((i) => i.name === levelInfo.displayName)
        if (item) {
            item.count++
        }
    })
}

export const fetchAndParseGroupSet = async (engine, groupSet) => {
    try {
        const { groupSets } = await engine.query(ORG_UNITS_GROUP_SET_QUERY, {
            variables: { id: groupSet?.id },
        })
        return {
            organisationUnitGroups: parseGroupSet({
                organisationUnitGroups: groupSets.organisationUnitGroups,
            }),
            name: groupSets.name,
        }
    } catch {
        return null
    }
}

export const loadGroupSetData = async (engine, groupSet, includeGroupSets) => {
    if (!includeGroupSets || groupSet.organisationUnitGroups) {
        return null
    }
    const parsed = await fetchAndParseGroupSet(engine, groupSet)
    if (!parsed) {
        return i18n.t('GroupSet used for styling was not found')
    }
    groupSet.organisationUnitGroups = parsed.organisationUnitGroups
    groupSet.name = parsed.name
    return null
}

export const fetchAssociatedGeometries = async (
    engine,
    {
        orgUnitIds,
        keyAnalysisDisplayProperty,
        includeGroupSets,
        coordinateField,
        userId,
    },
    filterGeoFeatures = (items) => items
) => {
    const rawData = await engine.query(GEOFEATURES_QUERY, {
        variables: {
            orgUnitIds,
            keyAnalysisDisplayProperty,
            includeGroupSets,
            coordinateField: coordinateField.id,
            userId,
        },
    })
    return rawData?.geoFeatures
        ? toGeoJson(filterGeoFeatures(rawData.geoFeatures))
        : null
}

// Combines main org unit features with associated geometries
export const addAssociatedGeometries = (mainFeatures, associatedGeometries) => {
    // Return main features if there are no associated geomteries
    if (!associatedGeometries) {
        return mainFeatures
    }

    // If there are associated geometries we only return main features that are
    // points - and only if the associated geometry is not existing or not a point.
    // The returned main feature points with an associated geometry gets an extra
    // "hasAdditionalGeometry" property (used to only show the same org unit once
    // in the data table).
    return mainFeatures
        .filter((f) => {
            const associated = associatedGeometries.find((a) => a.id === f.id)

            if (f.geometry.type === 'Point') {
                return associated ? associated.geometry.type !== 'Point' : true
            } else {
                return false
            }
        })
        .map((f) => {
            const associated = associatedGeometries.some((a) => a.id === f.id)

            return associated
                ? {
                      ...f,
                      properties: {
                          ...f.properties,
                          hasAdditionalGeometry: true,
                      },
                  }
                : f
        })
        .concat(associatedGeometries)
}
