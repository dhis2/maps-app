import { render, screen } from '@testing-library/react'
import React from 'react'
import RowActions from '../RowActions.jsx'

describe('RowActions', () => {
    test('an available action is a button named after it', () => {
        render(<RowActions onOpenProfile={jest.fn()} onZoomTo={jest.fn()} />)

        const zoom = screen.getByRole('button', { name: 'Zoom to feature' })
        expect(zoom).not.toHaveAttribute('aria-disabled')
        expect(zoom).not.toHaveAccessibleDescription()
    })

    test('an unavailable action stays focusable and gives its reason to keyboard and screen reader users', () => {
        render(<RowActions onOpenProfile={jest.fn()} />)

        const zoom = screen.getByRole('button', { name: 'Zoom to feature' })
        expect(zoom).toHaveAttribute('aria-disabled', 'true')
        expect(zoom).not.toBeDisabled()
        expect(zoom).toHaveAccessibleDescription('Not on the map')
    })
})
