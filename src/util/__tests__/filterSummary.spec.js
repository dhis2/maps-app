import { getFilterSummary } from '../filterSummary.js'

const summary = (filter, formatKey = (key) => key) =>
    getFilterSummary({ excluded: [''], ...filter }, formatKey)

describe('getFilterSummary', () => {
    test.each([
        [{ type: 'text', operator: 'contains', value: 'bo' }, 'contains "bo"'],
        [
            { type: 'text', operator: 'notContains', value: 'bo' },
            'does not contain "bo"',
        ],
        [{ type: 'text', operator: 'is', value: 'Bo' }, 'is "Bo"'],
        [
            { type: 'text', operator: 'startsWith', value: 'k' },
            'starts with "k"',
        ],
        [{ type: 'number', operator: 'gte', value: '5' }, '≥ 5'],
        [
            { type: 'number', operator: 'between', value: '1', value2: '5' },
            '1 – 5',
        ],
        [
            { type: 'date', operator: 'on', value: '2024-01-01' },
            'on 2024-01-01',
        ],
        [
            { type: 'date', operator: 'after', value: '2024-01-01' },
            'after 2024-01-01',
        ],
        [{ type: 'time', operator: 'on', value: '08:10' }, 'at 08:10'],
        [
            {
                type: 'time',
                operator: 'betweenAcrossMidnight',
                value: '22:00',
                value2: '06:00',
            },
            '22:00 – 06:00',
        ],
    ])('reads the condition of %j as %j', (filter, text) => {
        expect(summary(filter)).toBe(text)
    })

    test('lists up to two unchecked values by the cells’ text, then counts the rest', () => {
        const names = { bo: 'Bo', kono: 'Kono', kenema: 'Kenema' }
        const formatKey = (key) => names[key]

        expect(summary({ type: 'text', excluded: ['bo'] }, formatKey)).toBe(
            'not Bo'
        )
        expect(
            summary(
                { type: 'text', excluded: ['bo', 'kono', 'kenema'] },
                formatKey
            )
        ).toBe('not Bo, Kono +1')
    })

    test('names "No value" only where it differs from what the condition sets', () => {
        const condition = { type: 'number', operator: 'gt', value: '5' }

        expect(summary(condition)).toBe('> 5')
        expect(summary({ ...condition, excluded: [] })).toBe('> 5, or no value')
        expect(summary({ type: 'text', excluded: [''] })).toBe('with a value')
    })

    test('joins the condition and the unchecked values', () => {
        expect(
            summary({
                type: 'text',
                operator: 'contains',
                value: 'bo',
                excluded: ['', 'Bombali'],
            })
        ).toBe('contains "bo", not Bombali')
    })
})
