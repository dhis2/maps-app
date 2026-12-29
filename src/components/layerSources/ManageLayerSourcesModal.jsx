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
import React, { useState } from 'react'
import getEarthEngineLayers from '../../constants/earthEngineLayers/index.js'
import { useDefaultLayerSources } from '../../hooks/useAvailableLayerSources.js'
import useDisabledLayerSources from '../../hooks/useDisabledLayerSources.js'
import useKeyDown from '../../hooks/useKeyDown.js'
import useManagedLayerSources from '../../hooks/useManagedLayerSources.js'
import {
    LAYER_SOURCE_FILTER_ALL,
    LAYER_SOURCE_ORIGIN_EARTH_ENGINE,
    SORT_BY_TYPE,
    filterLayerSourceSections,
    getLayerSourceOrigin,
    getManagedLayerSourceId,
    getOriginLabel,
    groupLayerSourcesByOrigin,
    sortLayerSources,
} from '../../util/layerSources.js'
import LayerSourceSearch from '../layers/overlays/LayerSourceSearch.jsx'
import LayerSourceSort from '../layers/overlays/LayerSourceSort.jsx'
import LayerSource from './LayerSource.jsx'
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
    const [sortBy, setSortBy] = useState(SORT_BY_TYPE)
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

    const states = sections.flatMap((section) =>
        section.layerSources.map((layer) => isEnabled(section.origin, layer))
    )
    const shownSections = filterLayerSourceSections(sections, {
        search,
        origin,
        status,
        isEnabled,
    })

    const renderLayerSource = (sectionOrigin, layerSource, showOrigin) => {
        const id = getManagedLayerSourceId(layerSource)
        return (
            <LayerSource
                key={id}
                layerSource={layerSource}
                isEnabled={isEnabled(sectionOrigin, layerSource)}
                onToggle={() => toggle(sectionOrigin, id)}
                showOrigin={showOrigin}
            />
        )
    }

    return (
        <Modal
            onClose={onClose}
            large
            position="middle"
            dataTest="managelayersourcesmodal"
        >
            <ModalTitle dataTest="managelayersourcesmodal-title">
                {i18n.t('Manage available layer sources')}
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
                    <LayerSourceSort
                        sortBy={sortBy}
                        onChange={setSortBy}
                        dataTest="managelayersources-sort"
                    />
                </div>
            </div>
            <ModalContent dataTest="managelayersourcesmodal-content">
                {shownSections.length === 0 && (
                    <div
                        className={styles.empty}
                        data-test="managelayersources-empty"
                    >
                        {i18n.t('No layers match the search and filters.')}
                    </div>
                )}
                {sortBy === SORT_BY_TYPE
                    ? shownSections.map((section) => (
                          <section
                              key={section.origin}
                              className={styles.section}
                              data-test={`managelayersources-section-${section.origin}`}
                          >
                              <h3 className={styles.sectionTitle}>
                                  {getOriginLabel(section.origin)}
                              </h3>
                              {section.layerSources.map((layerSource) =>
                                  renderLayerSource(section.origin, layerSource)
                              )}
                          </section>
                      ))
                    : sortLayerSources(
                          shownSections.flatMap(
                              (section) => section.layerSources
                          ),
                          sortBy
                      ).map((layerSource) =>
                          renderLayerSource(
                              getLayerSourceOrigin(layerSource),
                              layerSource,
                              true
                          )
                      )}
            </ModalContent>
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
