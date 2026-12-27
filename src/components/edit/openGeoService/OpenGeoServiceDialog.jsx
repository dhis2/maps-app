import { useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useEffect, useMemo, useState } from 'react'
import { useDispatch } from 'react-redux'
import {
    setOpenGeoServiceSelection,
    setOrgUnits,
} from '../../../actions/layerEdit.js'
import { DEFAULT_ORG_UNIT_LEVEL } from '../../../constants/layers.js'
import {
    fetchCollection,
    fetchOpenGeoServiceUrl,
    formatStep,
    getDimensions,
    isRasterCollection,
    resolveSelection,
} from '../../../util/openGeoService.js'
import { DatePicker, SelectField, Tab, Tabs } from '../../core/index.js'
import OrgUnitSelect from '../../orgunits/OrgUnitSelect.jsx'
import styles from '../styles/LayerDialog.module.css'

const DAILY_STEP = 'P1D'

const getLabel = ({ key, isTemporal }) => {
    if (isTemporal) {
        return i18n.t('Period')
    }
    return key.charAt(0).toUpperCase() + key.slice(1).replaceAll('_', ' ')
}

const DimensionSelect = ({ dimension, value, onChange }) => {
    const { isTemporal, step, steps } = dimension
    const label = getLabel(dimension)
    const [missingDate, setMissingDate] = useState()

    // Daily datasets have too many steps for a select
    if (isTemporal && step === DAILY_STEP) {
        const first = steps[0]
        const last = steps[steps.length - 1]
        return (
            <>
                <DatePicker
                    label={label}
                    defaultVal={String(value)}
                    min={first}
                    max={last}
                    onBlur={(date) => {
                        const isStep = steps.includes(date)
                        setMissingDate(isStep ? undefined : date)
                        if (isStep) {
                            onChange(date)
                        }
                    }}
                />
                <div className={styles.paragraph}>
                    {missingDate
                        ? i18n.t(
                              'There is no data for {{date}}. Data is available from {{first}} to {{last}}',
                              { date: missingDate, first, last }
                          )
                        : i18n.t(
                              'Data is available from {{first}} to {{last}}',
                              { first, last }
                          )}
                </div>
            </>
        )
    }

    // Latest period first
    const values = isTemporal ? [...steps].reverse() : steps
    const items = values.map((v) => ({
        id: v,
        name: formatStep(v, dimension),
    }))

    return (
        <SelectField
            label={label}
            items={items}
            value={value}
            filterable={items.length > 20}
            onChange={(item) => onChange(item.id)}
            className={styles.select}
        />
    )
}

DimensionSelect.propTypes = {
    dimension: PropTypes.object.isRequired,
    onChange: PropTypes.func.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
}

const OpenGeoServiceDialog = ({
    config,
    orgUnits,
    rows,
    validateLayer,
    onLayerValidation,
}) => {
    const [collection, setCollection] = useState()
    const [error, setError] = useState()
    const [tab, setTab] = useState('data')
    const engine = useDataEngine()
    const dispatch = useDispatch()
    const { datasetId, selection } = config

    useEffect(() => {
        fetchOpenGeoServiceUrl(engine)
            .then((url) => fetchCollection(url, datasetId))
            .then(setCollection)
            .catch(() => setError(i18n.t('The dataset is not available')))
    }, [engine, datasetId])

    const dimensions = useMemo(
        () => (collection ? getDimensions(collection) : []),
        [collection]
    )
    // A saved step the dataset no longer has shows the step the map draws instead
    const values = resolveSelection(dimensions, selection)
    const isRaster = isRasterCollection(collection)

    // Org units over a raster, at the default level as for an Earth Engine layer, with the
    // values GeoService computed for them
    useEffect(() => {
        const defaultLevel = orgUnits?.levels?.[DEFAULT_ORG_UNIT_LEVEL]
        if (isRaster && !rows && defaultLevel) {
            dispatch(
                setOrgUnits({
                    dimension: 'ou',
                    items: [
                        {
                            id: `LEVEL-${defaultLevel.id}`,
                            name: defaultLevel.name,
                        },
                    ],
                })
            )
        }
    }, [isRaster, rows, orgUnits, dispatch])

    useEffect(() => {
        if (validateLayer) {
            onLayerValidation(!!collection)
        }
    }, [validateLayer, onLayerValidation, collection])

    let content

    if (error) {
        content = <div className={styles.error}>{error}</div>
    } else if (collection) {
        content = (
            <div className={styles.flexRowFlow}>
                {collection.description && (
                    <div className={styles.paragraph}>
                        {collection.description}
                    </div>
                )}
                {dimensions.map((dimension) => (
                    <DimensionSelect
                        key={dimension.key}
                        dimension={dimension}
                        value={values[dimension.key]}
                        onChange={(value) =>
                            dispatch(
                                setOpenGeoServiceSelection({
                                    [dimension.key]: value,
                                })
                            )
                        }
                    />
                ))}
            </div>
        )
    } else {
        content = <CircularLoader small />
    }

    return (
        <div className={styles.content}>
            <Tabs value={tab} onChange={setTab}>
                <Tab value="data">{i18n.t('Data')}</Tab>
                {isRaster && (
                    <Tab value="orgunits">{i18n.t('Organisation Units')}</Tab>
                )}
            </Tabs>
            <div className={styles.tabContent}>
                {tab === 'orgunits' && isRaster ? <OrgUnitSelect /> : content}
            </div>
        </div>
    )
}

OpenGeoServiceDialog.propTypes = {
    config: PropTypes.shape({
        datasetId: PropTypes.string.isRequired,
        selection: PropTypes.object,
    }).isRequired,
    validateLayer: PropTypes.bool.isRequired,
    onLayerValidation: PropTypes.func.isRequired,
    orgUnits: PropTypes.object,
    rows: PropTypes.array,
}

export default OpenGeoServiceDialog
