import { CustomDataProvider } from '@dhis2/app-runtime'
import { renderHook, waitFor } from '@testing-library/react'
import log from 'loglevel'
import React from 'react'
import useOptionSet, {
    __resetOptionSetSessionCacheForTests,
} from '../useOptionSet.js'

const OPTION_SETS = {
    discharge: {
        id: 'discharge',
        name: 'Mode of discharge',
        options: [{ name: 'Discharged' }, { name: 'Died' }],
    },
    doses: {
        id: 'doses',
        name: 'Vaccine doses',
        options: [{ name: 'One' }, { name: 'Two' }],
    },
}

const fetchOptionSet = jest.fn()

const wrapper = ({ children }) => (
    <CustomDataProvider data={{ optionSets: fetchOptionSet }}>
        {children}
    </CustomDataProvider>
)

const renderOptionSet = (id) =>
    renderHook(({ id }) => useOptionSet(id), {
        initialProps: { id },
        wrapper,
    })

const loadOptionSet = async (id) => {
    const hook = renderOptionSet(id)
    await waitFor(() =>
        expect(hook.result.current.optionSet).toEqual(OPTION_SETS[id])
    )
    return hook
}

beforeEach(() => {
    __resetOptionSetSessionCacheForTests()
    fetchOptionSet.mockImplementation(async (type, { id }) => OPTION_SETS[id])
})

describe('useOptionSet', () => {
    test('loads the option set of the given id', async () => {
        await loadOptionSet('discharge')
        expect(fetchOptionSet).toHaveBeenCalledTimes(1)
        expect(fetchOptionSet).toHaveBeenCalledWith(
            'read',
            expect.objectContaining({
                resource: 'optionSets',
                id: 'discharge',
            }),
            expect.anything()
        )
    })

    test('loads nothing without an id', () => {
        const { result } = renderOptionSet(undefined)
        expect(result.current.optionSet).toBeNull()
        expect(fetchOptionSet).not.toHaveBeenCalled()
    })

    test('gives an option set loaded earlier at once, without a new request, as a data table filter opens again', async () => {
        const first = await loadOptionSet('discharge')
        first.unmount()

        const { result } = renderOptionSet('discharge')

        expect(result.current.optionSet).toEqual(OPTION_SETS.discharge)
        expect(fetchOptionSet).toHaveBeenCalledTimes(1)
    })

    test('sends one request for components asking for the same option set at once', async () => {
        const { result } = renderHook(
            () => [useOptionSet('discharge'), useOptionSet('discharge')],
            { wrapper }
        )
        await waitFor(() =>
            expect(result.current.map(({ optionSet }) => optionSet)).toEqual([
                OPTION_SETS.discharge,
                OPTION_SETS.discharge,
            ])
        )
        expect(fetchOptionSet).toHaveBeenCalledTimes(1)
    })

    test('gives only the option set of the current id', async () => {
        const hook = await loadOptionSet('discharge')

        hook.rerender({ id: 'doses' })

        expect(hook.result.current.optionSet).toBeNull()
        await waitFor(() =>
            expect(hook.result.current.optionSet).toEqual(OPTION_SETS.doses)
        )
    })

    test('tries a failed request again the next time the option set is asked for', async () => {
        jest.spyOn(log, 'error').mockImplementation(() => {})
        fetchOptionSet.mockRejectedValueOnce(new Error('Server error'))

        const first = renderOptionSet('discharge')
        await waitFor(() => expect(log.error).toHaveBeenCalled())
        expect(first.result.current.optionSet).toBeNull()
        first.unmount()

        await loadOptionSet('discharge')
        expect(fetchOptionSet).toHaveBeenCalledTimes(2)
    })
})
