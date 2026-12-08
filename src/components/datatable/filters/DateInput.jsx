import PropTypes from 'prop-types'
import React from 'react'
import {
    DEFAULT_CALENDAR,
    DEFAULT_PLACEHOLDER,
    formatDateOnBlur,
    typeDate,
} from '../../../util/date.js'
import { useCachedData } from '../../cachedDataProvider/CachedDataProvider.jsx'
import { CalendarInput } from '../../periods/CalendarInput.jsx'
import useMaskCaret from './useMaskCaret.js'

// Dates are picked as in the layer dialogs, and compared as YYYY-MM-DD
const DateInput = ({ value, error, onChange, onBlur, onKeyDown, dataTest }) => {
    const { periodsSettings } = useCachedData()
    const { ref, getCaret, setCaret } = useMaskCaret()

    const onType = (date = '') => {
        if (date === value) {
            return
        }
        const typed = typeDate({ date, prevDate: value, caret: getCaret() })
        setCaret(typed.caret)
        onChange(typed.date)
    }

    return (
        <div ref={ref}>
            <CalendarInput
                dense
                calendar={DEFAULT_CALENDAR}
                locale={periodsSettings?.locale}
                date={value}
                error={error}
                placeholder={DEFAULT_PLACEHOLDER}
                onDateSelect={(date) => {
                    onChange(date?.calendarDateString ?? '')
                    onBlur?.()
                }}
                onChange={(e) => onType(e?.value)}
                onBlur={(e) => {
                    onChange(formatDateOnBlur(e?.value ?? ''))
                    onBlur?.()
                }}
                onKeyDown={onKeyDown}
                dataTest={dataTest}
            />
        </div>
    )
}

DateInput.propTypes = {
    dataTest: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    error: PropTypes.bool,
    onBlur: PropTypes.func,
    onKeyDown: PropTypes.func,
}

export default DateInput
