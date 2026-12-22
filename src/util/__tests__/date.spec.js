import { getNowInCalendar } from '@dhis2/multi-calendar-dates'
import {
    getMaxDaysInMonth,
    getMaxMonthsInYear,
    getCurrentYearInCalendar,
    getDefaultDatesInCalendar,
    replaceAt,
    formatDateInput,
    formatDateOnBlur,
    formatTimeInput,
    formatTimeOnBlur,
    typeDate,
    typeTime,
    nextCharIsAutoHyphen,
    nextCharIsManualHyphen,
} from '../date.js'

// only getNowInCalendar is mocked. The other functions are forwarded lazily,
// because spreading jest.requireActual in the factory fails
jest.mock('@dhis2/multi-calendar-dates', () => {
    const forward =
        (name) =>
        (...args) =>
            jest.requireActual('@dhis2/multi-calendar-dates')[name](...args)
    return {
        getNowInCalendar: jest.fn(),
        getDaysInMonth: forward('getDaysInMonth'),
        addToCalendarDate: forward('addToCalendarDate'),
        formatCalendarDate: forward('formatCalendarDate'),
    }
})

describe('getMaxDaysInMonth', () => {
    const testCases = [
        {
            calendar: 'iso8601',
            year: 2024,
            month: 2,
            expectedDays: 29, // Leap year in ISO8601
        },
        {
            calendar: 'iso8601',
            year: 2023,
            month: 2,
            expectedDays: 28, // Non-leap year in ISO8601
        },
        {
            calendar: 'iso8601',
            year: 1900,
            month: 2,
            expectedDays: 28, // Century year, not a leap year in ISO8601
        },
        {
            calendar: 'iso8601',
            year: 2000,
            month: 2,
            expectedDays: 29, // Divisible by 400, leap year in ISO8601
        },
        {
            calendar: 'gregory',
            year: 2024,
            month: 2,
            expectedDays: 29, // Leap year in Gregorian
        },
        {
            calendar: 'gregorian',
            year: 2023,
            month: 2,
            expectedDays: 28, // Non-leap year in Gregorian
        },
        {
            calendar: 'julian',
            year: 2024,
            month: 2,
            expectedDays: 29, // Leap year in Julian
        },
        {
            calendar: 'julian',
            year: 2023,
            month: 2,
            expectedDays: 28, // Non-leap year in Julian
        },
        {
            calendar: 'thai',
            year: 2567,
            month: 2,
            expectedDays: 29, // Leap year in Thai
        },
        {
            calendar: 'thai',
            year: 2566,
            month: 2,
            expectedDays: 28, // Non-leap year in Thai
        },
        /* coptic throws in @dhis2/multi-calendar-dates with ICU 78+ (Node 20.20+),
           a known issue left unfixed because coptic is a legacy calendar
        { 
            calendar: 'coptic',
            year: 2024,
            month: 13,
            expectedDays: 5, // Non-leap year in Coptic
        },
        {
            calendar: 'coptic',
            year: 2023,
            month: 13,
            expectedDays: 6, // Leap year in Coptic
        },
        */
        {
            calendar: 'ethiopian',
            year: 2024,
            month: 13,
            expectedDays: 5, // Non-leap in Ethiopian
        },
        {
            calendar: 'ethiopic',
            year: 2023,
            month: 13,
            expectedDays: 6, // Leap year in Ethiopian
        },
        {
            calendar: 'persian',
            year: 1403,
            month: 12,
            expectedDays: 30, // Leap year in Persian
        },
        {
            calendar: 'persian',
            year: 142,
            month: 12,
            expectedDays: 29, // Non-leap year in Persian
        },
        {
            calendar: 'islamic',
            year: 1447,
            month: 12,
            expectedDays: 30, // Leap year in Islamic
        },
        {
            calendar: 'islamic',
            year: 1445,
            month: 12,
            expectedDays: 29, // Non-leap year in Islamic
        },
        {
            calendar: 'nepali',
            year: 2081,
            month: 12,
            expectedDays: 31, // No leap year logic in Nepali
        },
        {
            calendar: 'nepali',
            year: 2080,
            month: 12,
            expectedDays: 30, // No leap year logic in Nepali
        },
    ]

    testCases.forEach(({ calendar, year, month, expectedDays }) => {
        it(`should return the correct number of days for ${calendar} calendar in ${year}-${month}`, () => {
            const result = getMaxDaysInMonth(year, month, calendar)
            expect(result).toBe(expectedDays)
        })
    })
})

describe('Nepali years out of range', () => {
    it.each([1969, 2101])('throws for Nepali year %s', (year) => {
        expect(() => getMaxDaysInMonth(year, 1, 'nepali')).toThrow(
            'Conversions are only possible between 1970 and 2100 in Nepali calendar'
        )
        expect(() => getMaxMonthsInYear(year, 'nepali')).toThrow(
            `Nepali year ${year} is out of range (1970-2100)`
        )
    })
})

describe('getMaxMonthsInYear', () => {
    const testCases = [
        { calendar: 'iso8601', year: 2024, expectedMonths: 12 },
        { calendar: 'gregory', year: 2024, expectedMonths: 12 },
        { calendar: 'coptic', year: 2024, expectedMonths: 13 },
        { calendar: 'ethiopian', year: 2024, expectedMonths: 13 },
        { calendar: 'islamic', year: 1445, expectedMonths: 12 },
        { calendar: 'julian', year: 2024, expectedMonths: 12 },
        { calendar: 'nepali', year: 2081, expectedMonths: 12 },
        { calendar: 'thai', year: 2567, expectedMonths: 12 },
        { calendar: 'persian', year: 1402, expectedMonths: 12 },
    ]

    testCases.forEach(({ calendar, year, expectedMonths }) => {
        it(`should return the correct number of months for ${calendar} calendar in ${year}`, () => {
            const result = getMaxMonthsInYear(year, calendar)
            expect(result).toBe(expectedMonths)
        })
    })
})

describe('getCurrentYearInCalendar', () => {
    getNowInCalendar.mockReturnValue({
        day: 15,
        month: 7,
        eraYear: 2024,
    })

    it('returns the current year', () => {
        expect(getCurrentYearInCalendar('gregory')).toBe(2024)
    })

    it('falls back to year for calendars without eras', () => {
        getNowInCalendar.mockReturnValueOnce({
            day: 9,
            month: 12,
            year: 1445,
        })
        expect(getCurrentYearInCalendar('islamic')).toBe(1445)
    })
})

describe('getDefaultDatesInCalendar', () => {
    it('should calculate correct startDate and endDate', () => {
        getNowInCalendar.mockReturnValue({
            day: 15,
            month: 7,
            eraYear: 2024,
        })

        const result = getDefaultDatesInCalendar()
        expect(result.startDate).toBe('2023-07-15') // One year before
        expect(result.endDate).toBe('2024-07-15') // Current year
    })

    it('falls back to year for calendars without eras', () => {
        getNowInCalendar.mockReturnValueOnce({
            day: 9,
            month: 12,
            year: 1445,
        })

        const result = getDefaultDatesInCalendar('islamic')
        expect(result.startDate).toBe('1444-12-09')
        expect(result.endDate).toBe('1445-12-09')
    })

    it('uses 28 February as startDate on 29 February', () => {
        getNowInCalendar.mockReturnValueOnce({
            day: 29,
            month: 2,
            eraYear: 2024,
        })

        const result = getDefaultDatesInCalendar()
        expect(result.startDate).toBe('2023-02-28')
        expect(result.endDate).toBe('2024-02-29')
    })
})

describe('replaceAt', () => {
    it('replaces character at given index with cleaned replacement', () => {
        const str1 = 'hello world'
        const str2 = '1'
        const result = replaceAt(str1, 6, str2)
        expect(result).toBe('hello 1orld')
    })

    it('does not modify string if replacement contains only non-digit characters', () => {
        const str1 = 'hello world'
        const str2 = 'X'
        const result = replaceAt(str1, 6, str2)
        expect(result).toBe('hello world')
    })

    it('if index is out of bounds (< 0)', () => {
        const str1 = 'hello world'
        const str2 = '1'
        expect(replaceAt(str1, -1, str2)).toBe('1ello world')
    })

    it('if index is out of bounds (> srt.length)', () => {
        const str1 = 'hello world'
        const str2 = '1'
        expect(replaceAt(str1, 20, str2)).toBe('hello world1')
    })

    it('replaces at the first character when index is 0', () => {
        const str1 = 'hello world'
        const str2 = '1'
        const result = replaceAt(str1, 0, str2)
        expect(result).toBe('1ello world')
    })
})

describe('formatDateInput - Overtyping', () => {
    getNowInCalendar.mockReturnValue({
        day: 15,
        month: 7,
        eraYear: 2024,
    })

    it('should allow replacing a single character in the year', () => {
        expect(
            formatDateInput({ date: '12024', prevDate: '2024', caret: 1 })
        ).toBe('1024')
        expect(
            formatDateInput({ date: '32024', prevDate: '2024', caret: 1 })
        ).toBe('3024')
    })

    it('should allow replacing a single character in the month', () => {
        expect(
            formatDateInput({ date: '2024-087', prevDate: '2024-07', caret: 7 })
        ).toBe('2024-08')
        expect(
            formatDateInput({ date: '2024-132', prevDate: '2024-12', caret: 7 })
        ).toBe('2024-12') // Invalid month
    })

    it('should allow replacing a single character in the day', () => {
        expect(
            formatDateInput({
                date: '2024-07-165',
                prevDate: '2024-07-15',
                caret: 10,
            })
        ).toBe('2024-07-16')
        expect(
            formatDateInput({
                date: '2024-07-321',
                prevDate: '2024-07-31',
                caret: 10,
            })
        ).toBe('2024-07-31') // Invalid day
    })

    it('should not change the date if overtyping occurs on a hyphen', () => {
        expect(
            formatDateInput({
                date: '2024-07--',
                prevDate: '2024-07-',
                caret: 8,
            })
        ).toBe('2024-07-')
    })

    it('should change the next character if overtyping occurs on a hyphen', () => {
        expect(
            formatDateInput({
                date: '20241-01',
                prevDate: '2024-01',
                caret: 5,
            })
        ).toBe('2024-11')
        expect(
            formatDateInput({
                date: '2024-011-01',
                prevDate: '2024-01-01',
                caret: 8,
            })
        ).toBe('2024-01-11')
    })

    it('should correct invalid values after overtyping', () => {
        expect(
            formatDateInput({
                date: '2024-001-15',
                prevDate: '2024-01-15',
                caret: 6,
            })
        ).toBe('2024-01-15') // Month correction
        expect(
            formatDateInput({
                date: '2024-07-001',
                prevDate: '2024-07-01',
                caret: 9,
            })
        ).toBe('2024-07-01') // Day correction
    })

    it('should not apply overtyping when a character is removed', () => {
        expect(
            formatDateInput({ date: '202', prevDate: '2024', caret: 3 })
        ).toBe('202')
        expect(
            formatDateInput({ date: '204-12', prevDate: '2024-12', caret: 2 })
        ).toBe('2024-12')
        expect(
            formatDateInput({ date: '2024-2', prevDate: '2024-12', caret: 5 })
        ).toBe('2024-12')
    })
})

describe('formatDateInput - Date correction', () => {
    getNowInCalendar.mockReturnValue({
        day: 15,
        month: 7,
        eraYear: 2024,
    })

    it('should remove non-numeric characters', () => {
        expect(formatDateInput({ date: '202a', prevDate: '202' })).toBe('202')
        expect(formatDateInput({ date: '2021-1b', prevDate: '2021-1' })).toBe(
            '2021-1'
        )
        expect(
            formatDateInput({ date: '2021-12-c', prevDate: '2021-12-' })
        ).toBe('2021-12')
    })

    it('should not allow years as 0000', () => {
        expect(formatDateInput({ date: '0000', prevDate: '000' })).toBe('2024')
    })

    it('should not allow months outside 1-12', () => {
        expect(
            formatDateInput({ date: '2021-13-01', prevDate: '2021-13-0' })
        ).toBe('2021-12-01')
        expect(
            formatDateInput({ date: '2021-00-01', prevDate: '2021-00-0' })
        ).toBe('2021-01-01')
    })

    it('should not allow days outside valid range for months', () => {
        expect(
            formatDateInput({ date: '2021-01-00', prevDate: '2021-01-0' })
        ).toBe('2021-01-01')
        expect(
            formatDateInput({ date: '2021-02-30', prevDate: '2021-02-3' })
        ).toBe('2021-02-28')
        expect(
            formatDateInput({ date: '2021-04-31', prevDate: '2021-04-3' })
        ).toBe('2021-04-30')
    })

    it('should handle partial input gracefully', () => {
        expect(formatDateInput({ date: '202', prevDate: '20' })).toBe('202')
        expect(formatDateInput({ date: '2021-1', prevDate: '2021-' })).toBe(
            '2021-1'
        )
        expect(formatDateInput({ date: '2021-12', prevDate: '2021-1' })).toBe(
            '2021-12'
        )
        expect(
            formatDateInput({ date: '2021-12-0', prevDate: '2021-12-' })
        ).toBe('2021-12-0')
    })

    it('should handle empty input', () => {
        expect(formatDateInput({ date: '' })).toBe('')
    })

    it('should truncate excess characters', () => {
        expect(
            formatDateInput({ date: '2021-12-015', prevDate: '2021-12-01' })
        ).toBe('2021-12-01')
        expect(
            formatDateInput({
                date: '2021-12-01-Extra',
                prevDate: '2021-12-01-Extr',
            })
        ).toBe('2021-12-01')
    })

    it('should correct invalid day ranges on leap years', () => {
        expect(
            formatDateInput({ date: '2020-02-30', prevDate: '2020-02-3' })
        ).toBe('2020-02-29') // 2020 is a leap year
        expect(
            formatDateInput({ date: '2021-02-29', prevDate: '2021-02-2' })
        ).toBe('2021-02-28') // 2021 is not a leap year
    })

    it('should allow valid dates', () => {
        expect(formatDateInput({ date: '2021-12-01' })).toBe('2021-12-01')
        expect(formatDateInput({ date: '2004-02-29' })).toBe('2004-02-29') // Leap year
    })
})

describe('formatDateOnBlur', () => {
    it('should remove the trailing dash when the length is 5 or 8 and ends with a dash', () => {
        expect(formatDateOnBlur('2021-')).toBe('2021') // Case 5 characters
        expect(formatDateOnBlur('2021-12-')).toBe('2021-12') // Case 8 characters
    })

    it('should pad the 9th character with "0" when the length is 9', () => {
        expect(formatDateOnBlur('2021-12-3')).toBe('2021-12-03') // Pad day
    })

    it('should return the input unchanged for other lengths or conditions', () => {
        expect(formatDateOnBlur('2021')).toBe('2021') // Length < 5
        expect(formatDateOnBlur('2021-12')).toBe('2021-12') // Valid date, no trailing dash
        expect(formatDateOnBlur('2021-12-03')).toBe('2021-12-03') // Properly formatted date
        expect(formatDateOnBlur('')).toBe('') // Empty input
    })
})

describe('typeDate', () => {
    it('formats the typed date and moves the caret past an added hyphen', () => {
        expect(typeDate({ date: '20251', prevDate: '2025', caret: 5 })).toEqual(
            { date: '2025-1', caret: 6 }
        )
    })

    it('keeps the caret on a typed hyphen', () => {
        expect(typeDate({ date: '2025-', prevDate: '2025', caret: 5 })).toEqual(
            { date: '2025-', caret: 5 }
        )
    })

    it('steps the caret back over a dropped character', () => {
        expect(
            typeDate({ date: '2025-0a', prevDate: '2025-0', caret: 7 })
        ).toEqual({ date: '2025-0', caret: 6 })
    })

    it('caps the month like the layer dialogs', () => {
        expect(
            typeDate({ date: '2025-13', prevDate: '2025-1', caret: 7 })
        ).toEqual({ date: '2025-12', caret: 7 })
    })
})

describe('formatTimeInput', () => {
    it('keeps digits and the colon only', () => {
        expect(formatTimeInput('1a4:3b0')).toBe('14:30')
        expect(formatTimeInput('pm')).toBe('')
        expect(formatTimeInput('')).toBe('')
    })

    it('adds the colon once a minute digit is typed', () => {
        expect(formatTimeInput('14')).toBe('14')
        expect(formatTimeInput('143')).toBe('14:3')
        expect(formatTimeInput('1430')).toBe('14:30')
        expect(formatTimeInput('14301')).toBe('14:30')
    })

    it('reads a first digit above 2 as a one-digit hour', () => {
        expect(formatTimeInput('9')).toBe('9')
        expect(formatTimeInput('930')).toBe('9:30')
    })

    it('keeps a typed colon, so the hour or minute can be edited apart', () => {
        expect(formatTimeInput('9:')).toBe('9:')
        expect(formatTimeInput('1:30')).toBe('1:30')
        expect(formatTimeInput('14:305')).toBe('14:30')
    })

    it('caps the hour at 23 and the minute at 59', () => {
        expect(formatTimeInput('25')).toBe('23')
        expect(formatTimeInput('24')).toBe('23')
        expect(formatTimeInput('2400')).toBe('23:00')
        expect(formatTimeInput('2475')).toBe('23:59')
        expect(formatTimeInput('0960')).toBe('09:59')
        expect(formatTimeInput('9:75')).toBe('9:59')
    })

    it('keeps midnight', () => {
        expect(formatTimeInput('0')).toBe('0')
        expect(formatTimeInput('00')).toBe('00')
        expect(formatTimeInput('0000')).toBe('00:00')
    })

    it('reads the digits after a second colon as minutes', () => {
        expect(formatTimeInput('1:2:3')).toBe('1:23')
    })
})

describe('typeTime', () => {
    // [value before, value typed, caret where the browser left it] gives [value, caret]
    it.each([
        [
            'typing at the end, past the added colon',
            ['14', '143', 3],
            ['14:3', 4],
        ],
        ['typing a colon', ['9', '9:', 2], ['9:', 2]],
        ['Backspace at the end', ['19:30', '19:3', 4], ['19:3', 4]],
        ['typing over the first digit', ['19:30', '019:30', 1], ['09:30', 1]],
        [
            'typing over the hour’s last digit',
            ['19:30', '109:30', 2],
            ['10:30', 2],
        ],
        [
            'typing before the colon goes on to the minutes',
            ['19:30', '195:30', 3],
            ['19:50', 4],
        ],
        ['typing over a minute', ['19:30', '19:530', 4], ['19:50', 4]],
        ['typing over the last minute', ['19:30', '19:370', 5], ['19:37', 5]],
        [
            'Backspace inside the time only moves the caret',
            ['19:30', '1:30', 1],
            ['19:30', 1],
        ],
        [
            'Backspace on the colon only moves the caret',
            ['19:30', '1930', 2],
            ['19:30', 2],
        ],
        [
            'Delete inside the time changes nothing',
            ['19:30', '9:30', 0],
            ['19:30', 0],
        ],
        [
            'a selection inside the time is not typed over, as in dates',
            ['19:30', '0:30', 1],
            ['19:30', 1],
        ],
        [
            'a letter typed inside the time',
            ['19:30', '1x9:30', 2],
            ['19:30', 1],
        ],
        ['everything selected and typed over', ['19:30', '5', 1], ['5', 1]],
        [
            'a time with seconds pasted in the empty field',
            ['', '14:30:00', 8],
            ['14:30', 5],
        ],
    ])('%s: %j gives %j', (_, [prevTime, time, caret], [expected, at]) => {
        expect(typeTime({ time, prevTime, caret })).toEqual({
            time: expected,
            caret: at,
        })
    })

    it('puts the caret at the end without a caret position', () => {
        expect(typeTime({ time: '1430' })).toEqual({ time: '14:30', caret: 5 })
    })
})

describe('formatTimeOnBlur', () => {
    it('completes a partial time to HH:MM', () => {
        expect(formatTimeOnBlur('9')).toBe('09:00')
        expect(formatTimeOnBlur('14')).toBe('14:00')
        expect(formatTimeOnBlur('14:')).toBe('14:00')
        expect(formatTimeOnBlur('9:30')).toBe('09:30')
        expect(formatTimeOnBlur('14:3')).toBe('14:03')
        expect(formatTimeOnBlur('9:5')).toBe('09:05')
        expect(formatTimeOnBlur(':30')).toBe('00:30')
    })

    it('leaves a complete time and an empty input unchanged, and empties a lone colon', () => {
        expect(formatTimeOnBlur('14:30')).toBe('14:30')
        expect(formatTimeOnBlur('')).toBe('')
        expect(formatTimeOnBlur(':')).toBe('')
    })

    it.each([
        '1',
        '9',
        '23',
        '29',
        '930',
        '1430',
        '2575',
        ':',
        ':5',
        '9:',
        '12:7',
        '1:2:3',
        'ab12cd',
        '12h30',
        '-1',
    ])('a typed %j leaves the field as a valid HH:MM or empty', (typed) => {
        const time = formatTimeOnBlur(formatTimeInput(typed))
        expect(time).toMatch(/^(([01]\d|2[0-3]):[0-5]\d)?$/)
    })
})

describe('nextCharIsAutoHyphen', () => {
    it('returns false when any argument is missing', () => {
        expect(nextCharIsAutoHyphen({ date: '', prevDate: '', caret: 0 })).toBe(
            false
        )
        expect(
            nextCharIsAutoHyphen({ date: '2022', prevDate: '2022', caret: 0 })
        ).toBe(false)
        expect(
            nextCharIsAutoHyphen({ date: '', prevDate: '2022-01', caret: 5 })
        ).toBe(false)
    })

    it('returns false if a non-digit character is inserted', () => {
        const result = nextCharIsAutoHyphen({
            date: '2022-0A',
            prevDate: '2022-0',
            caret: 7,
        })
        expect(result).toBe(false)
    })

    it('returns true when a digit is inserted at the hyphen position (position 5 or 8)', () => {
        const result1 = nextCharIsAutoHyphen({
            date: '20220',
            prevDate: '2022',
            caret: 5,
        })
        const result2 = nextCharIsAutoHyphen({
            date: '2022-011',
            prevDate: '2022-01',
            caret: 8,
        })

        expect(result1).toBe(true)
        expect(result2).toBe(true)
    })

    it('returns false if the inserted character is not a digit and caret is at hyphen position', () => {
        const result = nextCharIsAutoHyphen({
            date: '2022A',
            prevDate: '2022',
            caret: 5,
        })
        expect(result).toBe(false)
    })

    it('returns true if the caret is at the hyphen position and next character is a hyphen', () => {
        const result1 = nextCharIsAutoHyphen({
            date: '20220-',
            prevDate: '2022-',
            caret: 5,
        })
        const result2 = nextCharIsAutoHyphen({
            date: '2022-011-',
            prevDate: '2022-01-',
            caret: 8,
        })
        expect(result1).toBe(true)
        expect(result2).toBe(true)
    })

    it('returns true if adding an "early" hyphen', () => {
        const result = nextCharIsAutoHyphen({
            date: '2022-1-',
            prevDate: '2022-1',
            caret: 7,
        })
        expect(result).toBe(true)
    })

    it('returns false if the caret is not at the hyphen position', () => {
        const result = nextCharIsAutoHyphen({
            date: '2022-01',
            prevDate: '2022-0',
            caret: 6,
        })
        expect(result).toBe(false)
    })
})

describe('nextCharIsManualHyphen', () => {
    it('should return false if any of date, prevDate, or caret is missing', () => {
        expect(
            nextCharIsManualHyphen({
                date: '2022-12-12',
                prevDate: '2022-12-11',
                caret: undefined,
            })
        ).toBe(false)
        expect(
            nextCharIsManualHyphen({
                date: '2022-12-12',
                prevDate: undefined,
                caret: 5,
            })
        ).toBe(false)
        expect(
            nextCharIsManualHyphen({
                date: undefined,
                prevDate: '2022-12-11',
                caret: 5,
            })
        ).toBe(false)
        expect(
            nextCharIsManualHyphen({
                date: undefined,
                prevDate: undefined,
                caret: undefined,
            })
        ).toBe(false)
    })

    it('should return false if caret is not at positions 5 or 8', () => {
        const result1 = nextCharIsManualHyphen({
            date: '202',
            prevDate: '20',
            caret: 3,
        })
        const result2 = nextCharIsManualHyphen({
            date: '2022-12-12',
            prevDate: '2022-12-1',
            caret: 10,
        })
        expect(result1).toBe(false)
        expect(result2).toBe(false)
    })

    it('should return false if the inserted character is not a hyphen', () => {
        const result = nextCharIsManualHyphen({
            date: '20221',
            prevDate: '2022',
            caret: 5,
        })
        expect(result).toBe(false)
    })

    it('should return true if caret is at position 5 or 8 and inserted character is a hyphen', () => {
        const result1 = nextCharIsManualHyphen({
            date: '2022-',
            prevDate: '2022',
            caret: 5,
        })
        const result2 = nextCharIsManualHyphen({
            date: '2022-12-',
            prevDate: '2022-12',
            caret: 8,
        })
        expect(result1).toBe(true)
        expect(result2).toBe(true)
    })
})
