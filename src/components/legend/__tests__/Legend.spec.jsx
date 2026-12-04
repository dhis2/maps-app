import { render } from '@testing-library/react'
import React from 'react'
import Legend from '../Legend.jsx'

jest.mock('../../cachedDataProvider/CachedDataProvider.jsx', () => ({
    useCachedData: () => ({
        systemSettings: { keyAnalysisDigitGroupSeparator: 'SPACE' },
    }),
}))

beforeAll(() => {
    global.ResizeObserver = class {
        observe() {}
        disconnect() {}
    }
})

// The legend's rows as read, from the highest class to the lowest
const rowTexts = (props) => {
    const { container } = render(<Legend {...props} />)
    return [...container.querySelectorAll('tr')].map((row) =>
        [...row.cells]
            .map((cell) => cell.textContent)
            .join(' ')
            .replaceAll(/\s+/g, ' ')
            .trim()
    )
}

describe('Legend', () => {
    test('rounds every bound to the most decimals in the legend', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 1.33 },
            { color: '#b', startValue: 1.33, endValue: 2 },
        ]
        expect(rowTexts({ items })).toEqual(['1.33 – 2.00', '0.00 – 1.33'])
    })

    test('rounds every bound to the layer’s legend decimal places', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 1.33 },
            { color: '#b', startValue: 1.33, endValue: 2 },
        ]
        expect(rowTexts({ items, decimalPlaces: 1 })).toEqual([
            '1.3 – 2.0',
            '0.0 – 1.3',
        ])
    })

    test('shows integer bounds in full when they fit', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 1500 },
            { color: '#b', startValue: 1500, endValue: 3000 },
        ]
        expect(rowTexts({ items })).toEqual(['1 500 – 3 000', '0 – 1 500'])
    })

    test('shortens bounds when one is too long to fit', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 12345678.5 },
            { color: '#b', startValue: 12345678.5, endValue: 23456789.5 },
        ]
        expect(rowTexts({ items })).toEqual(['12.3M – 23.5M', '0.0 – 12.3M'])
    })

    test('shortens bounds shown next to class names', () => {
        const items = [
            { color: '#a', name: 'Low', startValue: 0, endValue: 5000 },
            { color: '#b', name: 'High', startValue: 5000, endValue: 20000 },
        ]
        expect(rowTexts({ items })).toEqual([
            'High 5.0k – 20.0k',
            'Low 0 – 5.0k',
        ])
    })

    test('uses scientific notation for every bound when a middle one needs it', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 2e12 },
            { color: '#b', startValue: 2e12, endValue: 5e12 },
        ]
        expect(rowTexts({ items })).toEqual([
            '2.0 +·E12 – 5.0 +·E12',
            '0.0 +·E0 – 2.0 +·E12',
        ])
    })

    test('shows the range once when the class names hold it', () => {
        const items = [
            { color: '#a', name: '0 - 10', startValue: 0, endValue: 10 },
            { color: '#b', name: '10 - 20', startValue: 10, endValue: 20 },
        ]
        expect(rowTexts({ items })).toEqual(['10 – 20', '0 – 10'])
    })

    test('lists special classes by name', () => {
        const items = [
            { color: '#a', startValue: 0, endValue: 10 },
            { color: '#c', name: 'No data', isNoData: true },
        ]
        expect(rowTexts({ items })).toEqual(['0 – 10', 'No data'])
    })
})
