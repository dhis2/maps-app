import i18n from '@dhis2/d2-i18n'
import {
    Modal,
    ModalTitle,
    ModalContent,
    ModalActions,
    Button,
    ButtonStrip,
} from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import { useDefaultLayerSources } from '../../hooks/useAvailableLayerSources.js'
import useDisabledLayerSources from '../../hooks/useDisabledLayerSources.js'
import useKeyDown from '../../hooks/useKeyDown.js'
import useManagedLayerSources from '../../hooks/useManagedLayerSources.js'
import {
    LAYER_SOURCE_FILTER_ALL,
    LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
    filterLayerSourceSections,
    getManagedLayerSourceId,
    getOriginLabel,
    groupLayerSourcesByOrigin,
} from '../../util/layerSources.js'
import LayerSourceDetails from '../layers/overlays/LayerSourceDetails.jsx'
import LayerSourceRow from '../layers/overlays/LayerSourceRow.jsx'
import LayerSourceSearch from '../layers/overlays/LayerSourceSearch.jsx'
import ManageLayerSourcesFilters from './ManageLayerSourcesFilters.jsx'
import styles from './styles/ManageLayerSourcesModal.module.css'

const nonLegacyEarthEngineLayers = getEarthEngineLayers().filter(
    (l) => !l.legacy
)

const ManageLayerSourcesModal = ({ onClose }) => {
    const { managedLayerSources, showLayerSource, hideLayerSource } =
        useManagedLayerSources()
    const { disabledIds, toggleDisabled } = useDisabledLayerSources()
    const defaultLayerSources = useDefaultLayerSources()
    const [search, setSearch] = useState('')
    const [origin, setOrigin] = useState(LAYER_SOURCE_FILTER_ALL)
    const [status, setStatus] = useState(LAYER_SOURCE_FILTER_ALL)
    const [info, setInfo] = useState(null)
    const sections = groupLayerSourcesByOrigin(
        defaultLayerSources,
        nonLegacyEarthEngineLayers
    )

    useKeyDown('Escape', onClose)

    // Earth Engine layers are on when listed, the others when not listed
    const isEnabled = (sectionOrigin, layerSource) => {
        const id = getManagedLayerSourceId(layerSource)
        return sectionOrigin === LAYER_SOURCE_ORIGIN_EARTH_ENGINE
            ? managedLayerSources.includes(id)
            : !disabledIds.includes(id)
    }

    const toggle = (sectionOrigin, id) => {
        if (sectionOrigin !== LAYER_SOURCE_ORIGIN_EARTH_ENGINE) {
            toggleDisabled(id)
        } else if (managedLayerSources.includes(id)) {
            hideLayerSource(id)
        } else {
            showLayerSource(id)
        }
    }

    const onShowInfo = (id, layer) =>
        setInfo((current) => (current?.id === id ? null : { id, layer }))

    const states = sections.flatMap((section) =>
        section.layerSources.map((layer) => isEnabled(section.origin, layer))
    )
    const shownSections = filterLayerSourceSections(sections, {
        search,
        origin,
        status,
        isEnabled,
    })

    return (
        <Modal
            onClose={onClose}
            fluid
            position="middle"
            dataTest="managelayersourcesmodal"
        >
            <ModalTitle dataTest="managelayersourcesmodal-title">
                {i18n.t('Configure available layer sources')}
            </ModalTitle>
            <div className={styles.header}>
                <div className={styles.description}>
                    {i18n.t(
                        'Choose which layer sources are available to add to maps. This selection applies to all users.'
                    )}
                </div>
                <div className={styles.toolbar}>
                    <LayerSourceSearch
                        value={search}
                        total={states.length}
                        onChange={setSearch}
                        dataTest="managelayersources-search"
                    />
                    <ManageLayerSourcesFilters
                        origin={origin}
                        status={status}
                        onOriginChange={setOrigin}
                        onStatusChange={setStatus}
                    />
                </div>
            </div>
            <div className={styles.body}>
                <ModalContent dataTest="managelayersourcesmodal-content">
                    {shownSections.length === 0 && (
                        <div
                            className={styles.empty}
                            data-test="managelayersources-empty"
                        >
                            {i18n.t('No layers match the search and filters.')}
                        </div>
                    )}
                    {shownSections.map((section) => (
                        <section
                            key={section.origin}
                            className={styles.section}
                            data-test={`managelayersources-section-${section.origin}`}
                        >
                            <h3 className={styles.sectionTitle}>
                                {getOriginLabel(section.origin)}
                            </h3>
                            {section.layerSources.map((layerSource) => {
                                const id = getManagedLayerSourceId(layerSource)
                                return (
                                    <LayerSourceRow
                                        key={id}
                                        layer={layerSource}
                                        checked={isEnabled(
                                            section.origin,
                                            layerSource
                                        )}
                                        isInfoOpen={id === info?.id}
                                        showOrigin={false}
                                        onClick={() =>
                                            toggle(section.origin, id)
                                        }
                                        onShowInfo={() =>
                                            onShowInfo(id, layerSource)
                                        }
                                    />
                                )
                            })}
                        </section>
                    ))}
                </ModalContent>
                {info ? (
                    <LayerSourceDetails
                        key={info.id}
                        layer={info.layer}
                        className={styles.details}
                        onClose={() => setInfo(null)}
                    />
                ) : (
                    <div className={cx(styles.details, styles.noDetails)}>
                        {i18n.t(
                            'Click the info button of a layer to see its details.'
                        )}
                    </div>
                )}
            </div>
            <ModalActions dataTest="managelayersourcesmodal-actions">
                <div className={styles.actions}>
                    <span
                        className={styles.count}
                        data-test="managelayersources-count"
                    >
                        {i18n.t('{{enabled}} of {{total}} layers enabled', {
                            enabled: states.filter(Boolean).length,
                            total: states.length,
                        })}
                    </span>
                    <ButtonStrip end>
                        <Button
                            dataTest="managelayersourcesmodal-button"
                            secondary
                            onClick={onClose}
                        >
                            {i18n.t('Close')}
                        </Button>
                    </ButtonStrip>
                </div>
            </ModalActions>
        </Modal>
    )
}

ManageLayerSourcesModal.propTypes = {
    onClose: PropTypes.func.isRequired,
}

export default ManageLayerSourcesModal
