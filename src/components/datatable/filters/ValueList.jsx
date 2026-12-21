import i18n from '@dhis2/d2-i18n'
import { Checkbox, Input } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import {
    ICON_UNCLASSIFIED,
    OPERATOR_IN,
    RENDERER_COLOR,
    RENDERER_GEOMETRY,
    RENDERER_ICON,
} from '../../../constants/dataTable.js'
import { isNoValueEntry, searchValues } from '../../../util/filterValues.js'
import ColorChip from '../cells/ColorChip.jsx'
import GeometrySymbol from '../cells/GeometrySymbol.jsx'
import LegendSymbol from '../cells/LegendSymbol.jsx'
import styles from './styles/Filters.module.css'

// Long lists show their first values; the search narrows them
const MAX_LISTED = 100

// Short lists are read at a glance, longer ones get a search box
const MAX_UNSEARCHED = 8

// An icon value shows its icon; unclassified facilities, without one, their dot as on the map
const IconSymbol = ({ entry }) => {
    if (entry.value !== ICON_UNCLASSIFIED) {
        return (
            <img
                className={styles.iconThumbnail}
                src={entry.value}
                alt=""
                onError={(e) => {
                    e.target.style.visibility = 'hidden'
                }}
            />
        )
    }
    return (
        <span
            className={styles.iconDot}
            style={{ backgroundColor: entry.color }}
        />
    )
}

IconSymbol.propTypes = {
    entry: PropTypes.object.isRequired,
}

const ValueLabel = ({ entry, renderer, isMonospace }) => {
    if (isNoValueEntry(entry)) {
        return <span className={styles.emptyOption}>{i18n.t('No value')}</span>
    }
    if (renderer === RENDERER_COLOR && !entry.isGone) {
        return (
            <ColorChip
                color={entry.value}
                className={cx({ [styles.monoLabel]: isMonospace })}
            >
                {entry.label}
            </ColorChip>
        )
    }
    // A legend class shows its icon or color, a geometry type its symbol
    return (
        <span className={cx({ [styles.monoLabel]: isMonospace })}>
            {renderer === RENDERER_GEOMETRY && (
                <GeometrySymbol
                    type={entry.value}
                    className={styles.geometry}
                />
            )}
            {renderer === RENDERER_ICON ? (
                !entry.isGone && <IconSymbol entry={entry} />
            ) : (
                <LegendSymbol iconUrl={entry.iconUrl} color={entry.color} />
            )}
            {entry.label}
        </span>
    )
}

ValueLabel.propTypes = {
    entry: PropTypes.object.isRequired,
    isMonospace: PropTypes.bool,
    renderer: PropTypes.string,
}

const getHeading = (operator) =>
    operator === OPERATOR_IN
        ? i18n.t('Keep rows with')
        : i18n.t('Leave out rows with')

// The column's values with a checkbox each, to pick those "is one of" keeps or "is not one of" leaves out
const ValueList = ({
    operator,
    listed,
    picked,
    hiddenValueCount = 0,
    renderer,
    isMonospace,
    formatCount,
    onChange,
}) => {
    // Never stored: it only narrows the list while the popover is open
    const [searchText, setSearchText] = useState('')
    const pickedKeys = new Set(picked)
    const valueCount = listed.filter((entry) => !isNoValueEntry(entry)).length
    const matched = searchValues(listed, searchText)
    // "No value" comes first, on top of the values shown
    const noValueRows = matched[0] && isNoValueEntry(matched[0]) ? 1 : 0
    const shown = matched.slice(0, MAX_LISTED + noValueRows)

    const toggle = (key) => {
        const next = new Set(pickedKeys)
        if (next.has(key)) {
            next.delete(key)
        } else {
            next.add(key)
        }
        onChange([...next])
    }

    // Both act on every value the search matches, those past the first ones shown included
    const matchedKeys = matched.map(({ key }) => key)
    const pickAll = () => onChange([...new Set([...picked, ...matchedKeys])])
    const unpickAll = () => {
        const unpicked = new Set(matchedKeys)
        onChange(picked.filter((key) => !unpicked.has(key)))
    }

    return (
        <div className={styles.stack}>
            <div className={styles.listHeader}>
                <span
                    className={styles.listHeading}
                    data-test="data-table-filter-values-heading"
                >
                    {getHeading(operator)}
                </span>
                <div className={styles.optionsMeta}>
                    <span data-test="data-table-filter-values-picked">
                        {i18n.t('{{picked}} of {{total}} picked', {
                            picked: formatCount(picked.length),
                            total: formatCount(listed.length),
                        })}
                    </span>
                    <span>
                        <button
                            type="button"
                            className={styles.linkButton}
                            onClick={pickAll}
                            data-test="data-table-filter-values-check-all"
                        >
                            {i18n.t('Select all')}
                        </button>
                        {' · '}
                        <button
                            type="button"
                            className={styles.linkButton}
                            onClick={unpickAll}
                            data-test="data-table-filter-values-uncheck-all"
                        >
                            {i18n.t('Deselect all')}
                        </button>
                    </span>
                </div>
            </div>
            {valueCount > MAX_UNSEARCHED && (
                <Input
                    dense
                    type="search"
                    placeholder={i18n.t('Search values')}
                    ariaLabel={i18n.t('Search values')}
                    value={searchText}
                    onChange={({ value }) => setSearchText(value)}
                    dataTest="data-table-filter-values-search"
                />
            )}
            <ul
                className={styles.optionList}
                data-test="data-table-filter-values-list"
            >
                {shown.map((entry) => (
                    <li
                        key={entry.key}
                        className={cx(styles.option, {
                            [styles.optionGone]: entry.isGone,
                        })}
                    >
                        <Checkbox
                            dense
                            className={styles.optionCheckbox}
                            checked={pickedKeys.has(entry.key)}
                            onChange={() => toggle(entry.key)}
                            label={
                                <span className={styles.optionLabel}>
                                    <ValueLabel
                                        entry={entry}
                                        renderer={renderer}
                                        isMonospace={isMonospace}
                                    />
                                    <span className={styles.count}>
                                        {formatCount(entry.count)}
                                    </span>
                                </span>
                            }
                        />
                    </li>
                ))}
                {!matched.length && (
                    <li className={styles.noMatch}>
                        {i18n.t('No value matches')}
                    </li>
                )}
            </ul>
            {matched.length > shown.length && (
                <span
                    className={styles.listNote}
                    data-test="data-table-filter-values-more"
                >
                    {i18n.t(
                        'The first {{max}} values are listed. Search to reach the others.',
                        { max: MAX_LISTED }
                    )}
                </span>
            )}
            {hiddenValueCount > 0 && (
                <span
                    className={styles.listNote}
                    data-test="data-table-filter-values-hidden"
                >
                    {i18n.t('{{count}} value hidden by other filters', {
                        count: hiddenValueCount,
                        defaultValue_plural:
                            '{{count}} values hidden by other filters',
                    })}
                </span>
            )}
        </div>
    )
}

ValueList.propTypes = {
    formatCount: PropTypes.func.isRequired,
    listed: PropTypes.arrayOf(PropTypes.object).isRequired,
    operator: PropTypes.string.isRequired,
    picked: PropTypes.arrayOf(PropTypes.string).isRequired,
    onChange: PropTypes.func.isRequired,
    hiddenValueCount: PropTypes.number,
    isMonospace: PropTypes.bool,
    renderer: PropTypes.string,
}

export default ValueList
