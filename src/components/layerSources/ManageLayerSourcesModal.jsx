import i18n from '@dhis2/d2-i18n'
import {
    Modal,
    ModalTitle,
    ModalContent,
    ModalActions,
    Button,
    ButtonStrip,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import { THEMATIC_LAYER } from '../../constants/layers.js'
import { useDefaultLayerSources } from '../../hooks/useAvailableLayerSources.js'
import useDisabledLayerSources from '../../hooks/useDisabledLayerSources.js'
import useKeyDown from '../../hooks/useKeyDown.js'
import useManagedLayerSources from '../../hooks/useManagedLayerSources.js'
import {
    LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
    getManagedLayerSourceId,
    getOriginLabel,
    groupLayerSourcesByOrigin,
} from '../../util/layerSources.js'
import LayerSource from './LayerSource.jsx'
import styles from './styles/ManageLayerSourcesModal.module.css'

const nonLegacyEarthEngineLayers = getEarthEngineLayers().filter(
    (l) => !l.legacy
)

const ManageLayerSourcesModal = ({ onClose }) => {
    const { managedLayerSources, showLayerSource, hideLayerSource } =
        useManagedLayerSources()
    const { disabledIds, toggleDisabled } = useDisabledLayerSources()
    const defaultLayerSources = useDefaultLayerSources()
    const sections = groupLayerSourcesByOrigin(
        defaultLayerSources,
        nonLegacyEarthEngineLayers
    )

    useKeyDown('Escape', onClose)

    // Earth Engine layers are on when listed, the others when not listed
    const isEnabled = (origin, id) =>
        origin === LAYER_SOURCE_ORIGIN_EARTH_ENGINE
            ? managedLayerSources.includes(id)
            : !disabledIds.includes(id)

    const toggle = (origin, id) => {
        if (origin !== LAYER_SOURCE_ORIGIN_EARTH_ENGINE) {
            toggleDisabled(id)
        } else if (managedLayerSources.includes(id)) {
            hideLayerSource(id)
        } else {
            showLayerSource(id)
        }
    }

    return (
        <Modal
            onClose={onClose}
            large
            position="middle"
            dataTest="managelayersourcesmodal"
        >
            <ModalTitle dataTest="managelayersourcesmodal-title">
                {i18n.t('Configure available layer sources')}
            </ModalTitle>
            <ModalContent dataTest="managelayersourcesmodal-content">
                <div className={styles.description}>
                    {i18n.t(
                        'Choose which layer sources are available to add to maps. This selection applies to all users.'
                    )}
                </div>
                {sections.map(({ origin, layerSources }) => (
                    <section
                        key={origin}
                        className={styles.section}
                        data-test={`managelayersources-section-${origin}`}
                    >
                        <h3 className={styles.sectionTitle}>
                            {getOriginLabel(origin)}
                        </h3>
                        {layerSources.map((layerSource) => {
                            const id = getManagedLayerSourceId(layerSource)
                            const enabled = isEnabled(origin, id)
                            return (
                                <LayerSource
                                    key={id}
                                    layerSource={layerSource}
                                    isEnabled={enabled}
                                    notice={
                                        id === THEMATIC_LAYER && !enabled
                                            ? i18n.t(
                                                  'Split view maps only take thematic layers, so no layer can be added to them.'
                                              )
                                            : undefined
                                    }
                                    onToggle={() => toggle(origin, id)}
                                />
                            )
                        })}
                    </section>
                ))}
            </ModalContent>
            <ModalActions dataTest="managelayersourcesmodal-actions">
                <ButtonStrip end>
                    <Button
                        dataTest="managelayersourcesmodal-button"
                        secondary
                        onClick={onClose}
                    >
                        {i18n.t('Close')}
                    </Button>
                </ButtonStrip>
            </ModalActions>
        </Modal>
    )
}

ManageLayerSourcesModal.propTypes = {
    onClose: PropTypes.func.isRequired,
}

export default ManageLayerSourcesModal
