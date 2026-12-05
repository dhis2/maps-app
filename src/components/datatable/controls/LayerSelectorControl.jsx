import { SingleSelect, SingleSelectOption } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { useDispatch } from 'react-redux'
import { setActiveDataTableLayer } from '../../../actions/dataTable.js'
import styles from './styles/LayerSelectorControl.module.css'

const LayerSelectorControl = ({ layers, activeLayerId }) => {
    const dispatch = useDispatch()

    return (
        <div className={styles.layerSelector}>
            <SingleSelect
                dense
                selected={activeLayerId}
                onChange={({ selected }) =>
                    dispatch(setActiveDataTableLayer(selected))
                }
                menuMaxWidth="480px"
                dataTest="data-table-layer-selector"
            >
                {layers.map(({ id, name }) => (
                    <SingleSelectOption key={id} value={id} label={name} />
                ))}
            </SingleSelect>
        </div>
    )
}

LayerSelectorControl.propTypes = {
    activeLayerId: PropTypes.string.isRequired,
    layers: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            name: PropTypes.string,
        })
    ).isRequired,
}

export default LayerSelectorControl
