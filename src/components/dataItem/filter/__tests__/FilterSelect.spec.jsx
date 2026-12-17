import { render, screen } from '@testing-library/react'
import React from 'react'
import { numberValueTypes } from '../../../../constants/valueTypes.js'
import FilterSelect from '../FilterSelect.jsx'

jest.mock('../../../../hooks/useOptionSet.js', () => ({
    __esModule: true,
    default: () => ({ optionSet: null }),
}))

describe('FilterSelect operators', () => {
    it.each([...numberValueTypes, 'DATE'])(
        'shows the "=" operator for %s',
        (valueType) => {
            render(<FilterSelect valueType={valueType} onChange={jest.fn()} />)
            expect(screen.getByText('Operator')).toBeInTheDocument()
            expect(screen.getByText('=')).toBeInTheDocument()
        }
    )

    it('shows text operators for TEXT', () => {
        render(<FilterSelect valueType="TEXT" onChange={jest.fn()} />)
        expect(screen.getByText('Operator')).toBeInTheDocument()
        expect(screen.getByText('contains')).toBeInTheDocument()
    })

    it('shows no operator for BOOLEAN', () => {
        render(<FilterSelect valueType="BOOLEAN" onChange={jest.fn()} />)
        expect(screen.queryByText('Operator')).not.toBeInTheDocument()
    })
})
