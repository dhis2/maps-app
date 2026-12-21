import { getValuesByPeriod, getValueMapsById } from '../thematicLoader.js'

const headers = [{ name: 'pe' }, { name: 'ou' }, { name: 'value' }]

describe('thematicLoader value extraction', () => {
    // Analytics returns row values as strings, and computed items (indicators,
    // calculations) serialize whole numbers with a trailing ".0" (e.g. "16082.0").
    // Both extractors must yield numbers so integers render without decimals.
    // See DHIS2-21037.

    test('getValueMapsById coerces string values to numbers', () => {
        const data = {
            headers,
            rows: [
                ['202501', 'ou1', '16082.0'],
                ['202501', 'ou2', '118.13'],
            ],
        }

        expect(getValueMapsById(data).valueById).toEqual({
            ou1: 16082,
            ou2: 118.13,
        })
    })

    test('getValuesByPeriod keeps each period value as a number, and as text with digit groups, as single-period maps show it', () => {
        const data = {
            headers,
            rows: [
                ['202501', 'ou1', '16082.0'],
                ['202501', 'ou2', '118.13'],
                ['202502', 'ou1', '238.0'],
            ],
        }

        expect(getValuesByPeriod(data, 'COMMA')).toEqual({
            202501: {
                ou1: { value: '16,082', rawValue: 16082 },
                ou2: { value: '118.13', rawValue: 118.13 },
            },
            202502: {
                ou1: { value: '238', rawValue: 238 },
            },
        })
    })

    test('getValuesByPeriod shows a value that is not a number as the server sent it', () => {
        const data = { headers, rows: [['202501', 'ou1', 'abc']] }

        expect(getValuesByPeriod(data, 'COMMA')['202501'].ou1).toEqual({
            value: 'abc',
            rawValue: Number.NaN,
        })
    })

    test('getValuesByPeriod and getValueMapsById agree on the same value', () => {
        const data = {
            headers,
            rows: [['202501', 'ou1', '238.0']],
        }

        const { valueById } = getValueMapsById(data)
        const byPeriod = getValuesByPeriod(data, 'COMMA')

        expect(byPeriod['202501'].ou1.rawValue).toBe(valueById.ou1)
    })
})
