import { render, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { Provider } from 'react-redux'
import configureMockStore from 'redux-mock-store'
import {
    DATA_TABLE_ACTIVE_LAYER_SET,
    FEATURE_HIGHLIGHT,
} from '../../../constants/actionTypes.js'
import ShowInDataTableButton from '../ShowInDataTableButton.jsx'

const mockStore = configureMockStore()

const renderButton = (layer) => {
    const store = mockStore({ map: { mapViews: [layer] } })
    render(
        <Provider store={store}>
            <ShowInDataTableButton layerId="layer1" featureId="bo" />
        </Provider>
    )
    return store
}

describe('ShowInDataTableButton', () => {
    test('shows the layer’s table and highlights the feature for it to scroll to', () => {
        const store = renderButton({
            id: 'layer1',
            layer: 'thematic',
            data: [],
        })

        fireEvent.click(screen.getByText('Show in data table'))

        expect(store.getActions()).toEqual([
            { type: DATA_TABLE_ACTIVE_LAYER_SET, id: 'layer1' },
            {
                type: FEATURE_HIGHLIGHT,
                payload: { id: 'bo', layerId: 'layer1', origin: 'popup' },
            },
        ])
    })

    test('is not offered for a layer without a table, like an Earth Engine layer without statistics', () => {
        renderButton({ id: 'layer1', layer: 'earthEngine', data: [] })

        expect(screen.queryByText('Show in data table')).not.toBeInTheDocument()
    })
})
