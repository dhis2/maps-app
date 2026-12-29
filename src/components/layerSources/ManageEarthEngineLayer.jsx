import i18n from '@dhis2/d2-i18n'
import PropTypes from 'prop-types'
import React from 'react'
import { getEarthEnginePeriodLabel } from '../../util/layerSourceProperties.js'
import { getEarthEngineDatasetGroups } from '../../util/layerSources.js'
import { Checkbox } from '../core/index.js'
import styles from './styles/ManageEarthEngineLayer.module.css'

// The datasets users can choose from when they add an Earth Engine layer
const ManageEarthEngineLayer = ({ layer, selectedIds, onChange }) => {
    const toggle = (layerId) =>
        onChange(
            selectedIds.includes(layerId)
                ? selectedIds.filter((id) => id !== layerId)
                : [...selectedIds, layerId]
        )

    return (
        <div
            className={styles.configure}
            data-test="managelayersources-configure"
        >
            <p className={styles.intro}>
                {i18n.t(
                    'Choose the {{name}} layer sources users can add to maps. In the layer dialog, users switch between the layer sources chosen here.',
                    { name: layer.name }
                )}
            </p>
            {getEarthEngineDatasetGroups(layer).map(({ id, name, items }) => (
                <section key={id} className={styles.group}>
                    {name && <h3 className={styles.groupName}>{name}</h3>}
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>{i18n.t('Layer source')}</th>
                                <th>{i18n.t('Period')}</th>
                                <th>{i18n.t('Spatial resolution')}</th>
                                <th>{i18n.t('Temporal coverage')}</th>
                                <th>{i18n.t('Source')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((dataset) => (
                                <tr key={dataset.layerId}>
                                    <td>
                                        <Checkbox
                                            dataTest="managelayersources-dataset"
                                            className={styles.checkbox}
                                            label={dataset.name}
                                            checked={selectedIds.includes(
                                                dataset.layerId
                                            )}
                                            onChange={() =>
                                                toggle(dataset.layerId)
                                            }
                                        />
                                    </td>
                                    <td>
                                        {getEarthEnginePeriodLabel(dataset)}
                                    </td>
                                    <td>{dataset.resolution?.spatial}</td>
                                    <td>
                                        {dataset.resolution?.temporalCoverage}
                                    </td>
                                    <td>{dataset.source}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            ))}
        </div>
    )
}

ManageEarthEngineLayer.propTypes = {
    layer: PropTypes.object.isRequired,
    selectedIds: PropTypes.array.isRequired,
    onChange: PropTypes.func.isRequired,
}

export default ManageEarthEngineLayer
