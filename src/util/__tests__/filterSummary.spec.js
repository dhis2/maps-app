import { getFilterSummary } from '../filterSummary.js'

const summary = (filter, formatKey = (key) => key) =>
    getFilterSummary(filter, formatKey)

const text = (operator, value) => ({ type: 'text', operator, value })
const ordered = (type, operator, [value, value2]) => ({
    type,
    operator,
    value,
    value2,
})

describe('getFilterSummary', () => {
    test.each([
        [text('contains', 'bo'), 'contains "bo"'],
        [text('notContains', 'bo'), 'does not contain "bo"'],
        [text('is', 'Bo'), 'is exactly "Bo"'],
        [text('isNot', 'Bo'), 'is not "Bo"'],
        [text('startsWith', 'bo'), 'starts with "bo"'],
        [text('endsWith', 'ma'), 'ends with "ma"'],
        [ordered('number', 'gte', ['5']), '≥ 5'],
        [ordered('number', 'between', ['1', '5']), '1 – 5'],
        [ordered('date', 'on', ['2024-01-01']), 'is exactly 2024-01-01'],
        [ordered('date', 'notOn', ['2024-01-01']), 'is not 2024-01-01'],
        [ordered('date', 'after', ['2024-01-01']), 'after 2024-01-01'],
        [
            ordered('date', 'onOrAfter', ['2024-01-01']),
            'after or including 2024-01-01',
        ],
        [ordered('date', 'before', ['2024-01-01']), 'before 2024-01-01'],
        [
            ordered('date', 'onOrBefore', ['2024-01-01']),
            'before or including 2024-01-01',
        ],
        [
            ordered('date', 'between', ['2024-01-01', '2024-03-31']),
            '2024-01-01 – 2024-03-31',
        ],
        [ordered('time', 'on', ['08:10']), 'is exactly 08:10'],
        [
            ordered('time', 'betweenAcrossMidnight', ['22:00', '06:00']),
            '22:00 – 06:00',
        ],
        [{ type: 'text', operator: 'empty' }, 'is empty'],
        [{ type: 'number', operator: 'notEmpty' }, 'is not empty'],
    ])('reads %j as %j', (filter, chip) => {
        expect(summary(filter)).toBe(chip)
    })

    test('lists the picked values by the cells’ text, the first two then a count', () => {
        const names = { bo: 'Bo', kono: 'Kono', kenema: 'Kenema' }
        const formatKey = (key) => names[key]

        expect(
            summary({ type: 'text', operator: 'in', values: ['bo'] }, formatKey)
        ).toBe('is one of Bo')
        expect(
            summary(
                {
                    type: 'text',
                    operator: 'notIn',
                    values: ['bo', 'kono', 'kenema'],
                },
                formatKey
            )
        ).toBe('is not one of Bo, Kono +1')
    })

    test('shows names with slashes, ampersands and quotes as they are, not as HTML entities', () => {
        const names = {
            yakaji: 'Sierra Leone / Bo / Baoma / Yakaji MCHP',
            mary: "Mary's Clinic & Lab",
            tugbebu: 'Sierra Leone / Bo / Baoma / Tugbebu CHP',
        }
        const formatKey = (key) => names[key]

        expect(
            summary(
                {
                    type: 'text',
                    operator: 'notIn',
                    values: ['yakaji', 'mary', 'tugbebu'],
                },
                formatKey
            )
        ).toBe(
            "is not one of Sierra Leone / Bo / Baoma / Yakaji MCHP, Mary's Clinic & Lab +1"
        )
        expect(
            summary({ type: 'text', operator: 'is', value: 'A/B & "C"' })
        ).toBe('is exactly "A/B & "C""')
    })

    test('a missing value is listed as "No value"', () => {
        expect(
            summary({ type: 'text', operator: 'notIn', values: ['', 'Bo'] })
        ).toBe('is not one of No value, Bo')
    })
})
