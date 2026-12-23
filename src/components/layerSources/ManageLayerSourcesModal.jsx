import i18n from '@dhis2/d2-i18n'
import {
    Modal,
    ModalTitle,
    ModalContent,
    ModalActions,
    Button,
    ButtonStrip,
    IconArrowLeft16,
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
    getEarthEngineLayerIds,
    getManagedLayerSourceId,
    getOriginLabel,
    groupLayerSources,
    groupLayerSourcesByOrigin,
} from '../../util/layerSources.js'
import LayerSourceDetails from '../layers/overlays/LayerSourceDetails.jsx'
import LayerSourceRow from '../layers/overlays/LayerSourceRow.jsx'
import LayerSourceSearch from '../layers/overlays/LayerSourceSearch.jsx'
import ManageEarthEngineLayer from './ManageEarthEngineLayer.jsx'
import ManageLayerSourcesFilters from './ManageLayerSourcesFilters.jsx'
import styles from './styles/ManageLayerSourcesModal.module.css'

// Grouped as in the Add layer list: one entry per layer, its datasets inside
const earthEngineEntries = groupLayerSources(
    getEarthEngineLayers().filter((l) => !l.legacy)
)

const ManageLayerSourcesModal = ({ onClose }) => {
    const { managedLayerSources, setShownLayerSources } =
        useManagedLayerSources()
    const { disabledIds, toggleDisabled } = useDisabledLayerSources()
    const defaultLayerSources = useDefaultLayerSources()
    const [search, setSearch] = useState('')
    const [origin, setOrigin] = useState(LAYER_SOURCE_FILTER_ALL)
    const [status, setStatus] = useState(LAYER_SOURCE_FILTER_ALL)
    const [info, setInfo] = useState(null)
    const [editing, setEditing] = useState(null)
    const sections = groupLayerSourcesByOrigin(
        defaultLayerSources,
        earthEngineEntries
    )

    useKeyDown('Escape', onClose)

    const getShownIds = (layerSource) =>
        getEarthEngineLayerIds(layerSource).filter((id) =>
            managedLayerSources.includes(id)
        )

    // Earth Engine layers are on when one of their datasets is listed, the others when not listed
    const isEnabled = (sectionOrigin, layerSource) =>
        sectionOrigin === LAYER_SOURCE_ORIGIN_EARTH_ENGINE
            ? getShownIds(layerSource).length > 0
            : !disabledIds.includes(getManagedLayerSourceId(layerSource))

    const isPartlyEnabled = (sectionOrigin, layerSource) => {
        if (sectionOrigin !== LAYER_SOURCE_ORIGIN_EARTH_ENGINE) {
            return false
        }
        const shown = getShownIds(layerSource).length
        return shown > 0 && shown < getEarthEngineLayerIds(layerSource).length
    }

    // A partly enabled Earth Engine layer is turned fully on
    const toggle = (sectionOrigin, layerSource) => {
        if (sectionOrigin !== LAYER_SOURCE_ORIGIN_EARTH_ENGINE) {
            toggleDisabled(getManagedLayerSourceId(layerSource))
            return
        }
        const layerIds = getEarthEngineLayerIds(layerSource)
        const allShown = getShownIds(layerSource).length === layerIds.length
        setShownLayerSources(layerIds, allShown ? [] : layerIds)
    }

    const getSummary = (sectionOrigin, layerSource) => {
        if (sectionOrigin !== LAYER_SOURCE_ORIGIN_EARTH_ENGINE) {
            return undefined
        }
        if (layerSource.items) {
            return i18n.t('{{enabled}} of {{total}} datasets enabled', {
                enabled: getShownIds(layerSource).length,
                total: getEarthEngineLayerIds(layerSource).length,
            })
        }
        const { spatial, temporalCoverage } = layerSource.resolution ?? {}
        return [spatial, temporalCoverage].filter(Boolean).join(' · ')
    }

    const onEdit = (layerSource) =>
        setEditing({
            layer: layerSource,
            selectedIds: getShownIds(layerSource),
        })

    const onSave = () => {
        setShownLayerSources(
            getEarthEngineLayerIds(editing.layer),
            editing.selectedIds
        )
        setEditing(null)
    }

    if (editing) {
        return (
            <Modal
                onClose={onClose}
                fluid
                position="middle"
                dataTest="managelayersourcesmodal"
            >
                <ModalTitle dataTest="managelayersourcesmodal-title">
                    {i18n.t('Configure {{name}}', {
                        name: editing.layer.name,
                    })}
                </ModalTitle>
                <div className={cx(styles.header, styles.toolbar)}>
                    <Button
                        small
                        secondary
                        icon={<IconArrowLeft16 />}
                        onClick={() => setEditing(null)}
                        dataTest="managelayersources-back"
                    >
                        {i18n.t('Back to all layer sources')}
                    </Button>
                </div>
                <div className={styles.body}>
                    {/* A new element, so it opens at the top whatever the list's scroll */}
                    <ModalContent
                        key="configure"
                        dataTest="managelayersourcesmodal-content"
                    >
                        <ManageEarthEngineLayer
                            layer={editing.layer}
                            selectedIds={editing.selectedIds}
                            onChange={(selectedIds) =>
                                setEditing({ ...editing, selectedIds })
                            }
                        />
                    </ModalContent>
                </div>
                <ModalActions dataTest="managelayersourcesmodal-actions">
                    <ButtonStrip end>
                        <Button
                            secondary
                            onClick={() => setEditing(null)}
                            dataTest="managelayersources-cancel"
                        >
                            {i18n.t('Cancel')}
                        </Button>
                        <Button
                            primary
                            onClick={onSave}
                            dataTest="managelayersources-save"
                        >
                            {i18n.t('Save')}
                        </Button>
                    </ButtonStrip>
                </ModalActions>
            </Modal>
        )
    }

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
                                        checked={
                                            isEnabled(
                                                section.origin,
                                                layerSource
                                            ) &&
                                            !isPartlyEnabled(
                                                section.origin,
                                                layerSource
                                            )
                                        }
                                        indeterminate={isPartlyEnabled(
                                            section.origin,
                                            layerSource
                                        )}
                                        isInfoOpen={id === info?.id}
                                        showOrigin={false}
                                        summary={getSummary(
                                            section.origin,
                                            layerSource
                                        )}
                                        onCheck={() =>
                                            toggle(section.origin, layerSource)
                                        }
                                        onClick={() =>
                                            setInfo({ id, layer: layerSource })
                                        }
                                        onEdit={
                                            layerSource.items
                                                ? onEdit
                                                : undefined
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
                        focusOnOpen={false}
                        onClose={() => setInfo(null)}
                    />
                ) : (
                    <div className={cx(styles.details, styles.noDetails)}>
                        {i18n.t('Click a layer to see its details.')}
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
