import { act, render, screen } from '@testing-library/react'
import React from 'react'
import NorthArrow from '../NorthArrow.jsx'

jest.mock('react-redux', () => ({
    useSelector: (selector) =>
        selector({
            download: { northArrowPosition: 'bottomright' },
            map: { basemap: {} },
        }),
}))

jest.mock('../../../hooks/useBasemapConfig.js', () => ({
    __esModule: true,
    default: () => ({ isDark: false }),
}))

const createMap = (bearing) => ({
    getBearing: jest.fn(() => bearing),
    on: jest.fn(),
    off: jest.fn(),
})

const getArrowTransform = () =>
    screen
        .getByTestId('north-arrow')
        .querySelector('path')
        .getAttribute('transform')

describe('NorthArrow', () => {
    it('rotates against the map bearing from the start', () => {
        render(<NorthArrow map={createMap(40)} downloadMapInfoOpen={false} />)
        expect(getArrowTransform()).toBe('rotate(-40, 24, 24)')
    })

    it('does not rotate when the map points north', () => {
        render(<NorthArrow map={createMap(0)} downloadMapInfoOpen={false} />)
        expect(getArrowTransform()).toBe('rotate(0, 24, 24)')
    })

    it('follows the map when it is rotated', () => {
        const map = createMap(40)
        render(<NorthArrow map={map} downloadMapInfoOpen={false} />)
        const onRotate = map.on.mock.calls.find(
            ([name]) => name === 'rotate'
        )[1]

        act(() => onRotate({ target: { getBearing: () => 90 } }))

        expect(getArrowTransform()).toBe('rotate(-90, 24, 24)')
    })

    it('removes the rotate listener on unmount', () => {
        const map = createMap(0)
        const { unmount } = render(
            <NorthArrow map={map} downloadMapInfoOpen={false} />
        )
        unmount()
        expect(map.off).toHaveBeenCalledWith('rotate', expect.any(Function))
    })
})
