import { useDataEngine } from '@dhis2/app-runtime'
import log from 'loglevel'
import { useEffect, useState } from 'react'

const OPTION_SET_QUERY = {
    optionSet: {
        resource: 'optionSets',
        id: ({ id }) => id,
        params: {
            fields: [
                'id',
                'displayName~rename(name)',
                'options[id,code,displayName~rename(name),style[color]]',
            ],
            paging: false,
        },
    },
}

// Option sets load once per session, so components showing the same one don't fetch it again
const optionSetSessionCache = new Map()
const optionSetRequests = new Map()

export const __resetOptionSetSessionCacheForTests = () => {
    optionSetSessionCache.clear()
    optionSetRequests.clear()
}

// Components asking for the same option set at once share one request
const requestOptionSet = (engine, id) => {
    if (!optionSetRequests.has(id)) {
        const request = engine
            .query(OPTION_SET_QUERY, { variables: { id } })
            .then(({ optionSet }) => {
                optionSetSessionCache.set(id, optionSet)
            })
            .finally(() => optionSetRequests.delete(id))
        optionSetRequests.set(id, request)
    }
    return optionSetRequests.get(id)
}

const useOptionSet = (optionSetId) => {
    const engine = useDataEngine()
    // Re-renders once the requested option set is in the cache
    const [, setLoadedId] = useState(null)

    useEffect(() => {
        if (!optionSetId || optionSetSessionCache.has(optionSetId)) {
            return
        }
        let cancelled = false
        requestOptionSet(engine, optionSetId)
            .then(() => !cancelled && setLoadedId(optionSetId))
            .catch(log.error)
        return () => {
            cancelled = true
        }
    }, [engine, optionSetId])

    return { optionSet: optionSetSessionCache.get(optionSetId) ?? null }
}

export default useOptionSet
