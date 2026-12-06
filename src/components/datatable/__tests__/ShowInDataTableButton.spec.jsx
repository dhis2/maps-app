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

describe('ShowInDataTableButton', () => {
    test('shows the layer’s table and highlights the feature for it to scroll to', () => {
        const store = mockStore({})
        render(
            <Provider store={store}>
                <ShowInDataTableButton layerId="layer1" featureId="bo" />
            </Provider>
        )

        fireEvent.click(screen.getByText('Show in data table'))

        expect(store.getActions()).toEqual([
            { type: DATA_TABLE_ACTIVE_LAYER_SET, id: 'layer1' },
            {
                type: FEATURE_HIGHLIGHT,
                payload: { id: 'bo', layerId: 'layer1', origin: 'popup' },
            },
        ])
    })
})
