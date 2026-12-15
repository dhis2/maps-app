import { act, render } from '@testing-library/react'
import PropTypes from 'prop-types'
import React from 'react'
import { MAP_EVENT_FEATURE_FIT } from '../../../constants/dataTable.js'
import Popup from '../Popup.jsx'

const createMap = () => {
    const listeners = new Map()
    return {
        openPopup: jest.fn(),
        closePopup: jest.fn(),
        on: (type, listener) => listeners.set(type, listener),
        off: (type) => listeners.delete(type),
        fire: (type, data) => listeners.get(type)?.({ type, ...data }),
    }
}

class MapContext extends React.Component {
    static propTypes = {
        children: PropTypes.node,
        map: PropTypes.object,
    }

    static childContextTypes = {
        map: PropTypes.object,
        isPlugin: PropTypes.bool,
    }

    getChildContext() {
        return { map: this.props.map, isPlugin: true }
    }

    render() {
        return this.props.children
    }
}

const onClose = jest.fn()
const clicked = [-11.2, 8.3]

const renderPopup = (map, coordinates = clicked) => (
    <MapContext map={map}>
        <Popup
            coordinates={coordinates}
            dataTableLayerId="layer-1"
            featureId="bo"
            onClose={onClose}
        >
            Bo
        </Popup>
    </MapContext>
)

const lastPosition = (map) => map.openPopup.mock.lastCall[1]

describe('Popup', () => {
    test('opens where the feature was clicked', () => {
        const map = createMap()
        render(renderPopup(map))

        expect(lastPosition(map)).toBe(clicked)
    })

    test('moves onto its feature when "Zoom to feature" zooms to it', () => {
        const map = createMap()
        render(renderPopup(map))

        act(() =>
            map.fire(MAP_EVENT_FEATURE_FIT, {
                layerId: 'layer-1',
                featureId: 'bo',
                coordinates: [-11, 8],
            })
        )

        expect(lastPosition(map)).toEqual([-11, 8])
    })

    test.each([
        ['another feature', { layerId: 'layer-1', featureId: 'kono' }],
        [
            'the same id in another layer',
            { layerId: 'layer-2', featureId: 'bo' },
        ],
    ])('stays where it is when "Zoom to feature" zooms to %s', (_, ids) => {
        const map = createMap()
        render(renderPopup(map))

        act(() =>
            map.fire(MAP_EVENT_FEATURE_FIT, { ...ids, coordinates: [-11, 8] })
        )

        expect(lastPosition(map)).toBe(clicked)
    })

    test('a new click opens it at the new spot, not where "Zoom to feature" moved it', () => {
        const map = createMap()
        const { rerender } = render(renderPopup(map))
        act(() =>
            map.fire(MAP_EVENT_FEATURE_FIT, {
                layerId: 'layer-1',
                featureId: 'bo',
                coordinates: [-11, 8],
            })
        )

        const clickedAgain = [-11.1, 8.1]
        rerender(renderPopup(map, clickedAgain))

        expect(lastPosition(map)).toBe(clickedAgain)
    })
})
