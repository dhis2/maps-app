import i18n from '@dhis2/d2-i18n'
import React from 'react'
import { filterData } from '../../../../util/filter.js'
import { getGeoService } from '../../../../util/openGeoService.js'
import Popup from '../../Popup.jsx'
import Alert from '../Alert.jsx'
import EarthEnginePopup from '../earthEngine/EarthEnginePopup.jsx'
import Layer from '../Layer.js'
import styles from '../styles/Popup.module.css'
import VectorTileLayer from './VectorTileLayer.js'
import ZarrLayer from './ZarrLayer.js'

// Org units are drawn as outlines over the raster: a transparent fill, so a click anywhere
// inside one opens its popup, and facilities as small dots
const TRANSPARENT = 'rgba(0, 0, 0, 0)'
const FACILITY_COLOR = '#333'
const FACILITY_RADIUS = 3

// An Open Geo Service dataset: a raster read from its Icechunk repository or a feature
// collection from its vector tiles. Over a raster, the org units chosen in the layer dialog are
// drawn with the values GeoService computed for them, shown as the Earth Engine layer shows its
// aggregations: in a popup, the data table and data download.
export default class OpenGeoServiceLayer extends Layer {
    state = {
        popup: null,
        valuePopup: null,
        error: null,
    }

    componentDidMount() {
        this.hasMounted = true
        this.publishAggregations()
    }

    componentDidUpdate(prev) {
        super.componentDidUpdate(prev)

        const { coordinate } = this.props
        if (coordinate && coordinate !== prev.coordinate) {
            this.showValue(coordinate)
        }
    }

    createLayer() {
        const { id, index, opacity, isVisible, render } = this.props
        const { map, isPlugin } = this.context

        // Not loaded, or the dataset is not available
        if (!render) {
            return
        }

        const options = { id, index, opacity, isVisible, render }

        this.layer =
            render.kind === 'vector'
                ? new VectorTileLayer({
                      ...options,
                      onClick: isPlugin
                          ? Function.prototype
                          : this.onFeatureClick.bind(this),
                  })
                : new ZarrLayer({
                      ...options,
                      onError: this.onError.bind(this),
                  })

        // A raster opens its repository as it is added: a failure is shown, not left unhandled
        Promise.resolve(map.addLayer(this.layer)).catch((error) =>
            this.onError(error)
        )
        this.createOrgUnitLayer()
        this.fitBoundsOnce()
    }

    createOrgUnitLayer() {
        const { id, index = 0, opacity, isVisible, data } = this.props
        const { map, isPlugin } = this.context

        if (!data?.length) {
            return
        }

        this.orgUnitLayer = map.createLayer({
            type: 'choropleth',
            id: `${id}-orgunits`,
            // Just above the raster
            index: index + 0.5,
            opacity,
            isVisible,
            data: this.getOrgUnitFeatures(),
            // Bound here: the base class creates the layer before this class's fields are set
            onClick: isPlugin ? undefined : this.onOrgUnitClick.bind(this),
            onRightClick: isPlugin
                ? undefined
                : this.onFeatureRightClick.bind(this),
        })
        map.addLayer(this.orgUnitLayer)

        // Not while the base class creates the layer during the first render
        if (this.hasMounted) {
            this.publishAggregations()
        }
    }

    // The values for the data table and data download (not available in the map plugin)
    publishAggregations() {
        const { id, data, orgUnitValues, setAggregations } = this.props
        if (data?.length) {
            setAggregations?.({ [id]: orgUnitValues || {} })
        }
    }

    // The org units left after the data table's filters, with their values for filtering
    getOrgUnitFeatures() {
        const { data, dataFilters, orgUnitValues = {} } = this.props
        const features = data.map((feature) => ({
            ...feature,
            properties: {
                ...feature.properties,
                ...orgUnitValues[feature.id],
                color:
                    feature.geometry.type === 'Point'
                        ? FACILITY_COLOR
                        : TRANSPARENT,
                radius: FACILITY_RADIUS,
            },
        }))
        return filterData(features, dataFilters)
    }

    async updateLayer(filterChange) {
        if (filterChange && this.orgUnitLayer) {
            // maps-gl keeps the features but does not redraw them, so the source is updated too
            this.orgUnitLayer.setFeatures(this.getOrgUnitFeatures())
            this.orgUnitLayer
                .getMapGL()
                ?.getSource(this.orgUnitLayer.getId())
                ?.setData({
                    type: 'FeatureCollection',
                    features: this.orgUnitLayer.getFeatures(),
                })
            return
        }
        await super.updateLayer()
    }

    async removeLayer() {
        if (this.orgUnitLayer) {
            const { id, setAggregations } = this.props
            await this.context.map.removeLayer(this.orgUnitLayer)
            delete this.orgUnitLayer
            setAggregations?.({ [id]: undefined })
        }
        await super.removeLayer()
    }

    setLayerOrder() {
        super.setLayerOrder()
        this.orgUnitLayer?.setIndex((this.props.index ?? 0) + 0.5)
    }

    setLayerVisibility() {
        this.layer?.setVisibility(this.props.isVisible)
        this.orgUnitLayer?.setVisibility(this.props.isVisible)
    }

    setLayerOpacity() {
        this.layer?.setOpacity(this.props.opacity)
        this.orgUnitLayer?.setOpacity(this.props.opacity)
    }

    // The raster's value at a point, read in the browser, as Earth Engine's "Show value"
    async showValue([lng, lat]) {
        const { render, name, legend } = this.props
        if (render?.kind !== 'raster') {
            return
        }
        const service = getGeoService(render.url)
        let value = null
        try {
            value = await service.valueAt(
                render.collection,
                [lng, lat],
                render.states
            )
        } catch (error) {
            this.onError(error)
            return
        }
        this.setState({
            valuePopup: {
                coordinates: [lng, lat],
                name,
                value,
                unit: legend?.unit,
            },
        })
    }

    // A clicked feature's attributes, in the side panel
    onFeatureClick(evt) {
        const { properties = {} } = evt.feature
        this.props.setFeatureProfile({
            name: properties.name || this.props.name,
            data: properties,
        })
    }

    onOrgUnitClick(evt) {
        this.setState({ popup: evt })
    }

    render() {
        const {
            legend,
            aggregationType,
            orgUnitValues,
            keyAnalysisDigitGroupSeparator,
        } = this.props
        const { popup, valuePopup, error } = this.state

        return (
            <>
                {error && (
                    <Alert
                        critical={true}
                        message={error}
                        onHidden={() => this.onErrorHidden()}
                    />
                )}
                {popup && aggregationType && (
                    <EarthEnginePopup
                        data={orgUnitValues || {}}
                        legend={legend}
                        valueType={aggregationType}
                        onClose={() => this.setState({ popup: null })}
                        keyAnalysisDigitGroupSeparator={
                            keyAnalysisDigitGroupSeparator
                        }
                        {...popup}
                    />
                )}
                {valuePopup && (
                    <Popup
                        coordinates={valuePopup.coordinates}
                        onClose={() => this.setState({ valuePopup: null })}
                        className={styles.earthEnginePopup}
                    >
                        <div className={styles.title}>{valuePopup.name}</div>
                        {valuePopup.value === null
                            ? i18n.t('No value')
                            : `${valuePopup.value.toLocaleString()} ${
                                  valuePopup.unit || ''
                              }`}
                    </Popup>
                )}
            </>
        )
    }
}
