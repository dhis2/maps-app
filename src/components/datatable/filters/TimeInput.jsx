import { Input } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import {
    TIME_PLACEHOLDER,
    formatTimeOnBlur,
    typeTime,
} from '../../../util/date.js'
import useMaskCaret from './useMaskCaret.js'

// Times are typed in 24-hour format, and compared as HH:MM
const TimeInput = ({ value, onChange, onBlur, ...props }) => {
    const { ref, getCaret, setCaret } = useMaskCaret()

    const onType = (time = '') => {
        if (time === value) {
            return
        }
        const typed = typeTime({ time, prevTime: value, caret: getCaret() })
        setCaret(typed.caret)
        onChange(typed.time)
    }

    return (
        <div ref={ref}>
            <Input
                dense
                {...props}
                value={value}
                placeholder={TIME_PLACEHOLDER}
                onChange={(e) => onType(e.value)}
                onBlur={(e) => {
                    onChange(formatTimeOnBlur(e.value))
                    onBlur?.()
                }}
            />
        </div>
    )
}

TimeInput.propTypes = {
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    onBlur: PropTypes.func,
}

export default TimeInput
