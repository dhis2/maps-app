import { useAlert, useDataEngine } from '@dhis2/app-runtime'
import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { ALERT_CRITICAL } from '../constants/alerts.js'

// One save at a time per key, so an older save never overwrites a newer one
const saveQueues = new Map()

// The data store request only: create the key the first time, update it afterwards
const writeIds = async (engine, resource, { ids, stored }) => {
    const mutate = (type) => engine.mutate({ resource, type, data: ids })
    if (stored) {
        return mutate('update')
    }
    try {
        return await mutate('create')
    } catch (error) {
        // Created in the meantime, for example from another tab
        if (error.details?.httpStatusCode !== 409) {
            throw error
        }
        return mutate('update')
    }
}

// One turn of the save queue: sends the ids shown when it starts, then marks them saved or undoes them
const saveIds = async ({
    engine,
    resource,
    select,
    set,
    dispatch,
    getState,
    onError,
}) => {
    const current = select(getState())
    if (current.ids === current.savedIds) {
        return
    }
    try {
        await writeIds(engine, resource, current)
        dispatch(
            set({
                ...select(getState()),
                savedIds: current.ids,
                stored: true,
            })
        )
    } catch {
        const latest = select(getState())
        // A later change is sent by the next save
        if (latest.ids === current.ids) {
            dispatch(set({ ...latest, ids: latest.savedIds }))
        }
        onError()
    }
}

// A list of layer source ids kept under one data store key, in the state
// that `select` reads and `set` writes: shown (ids), last saved (savedIds),
// whether the key exists (stored) or failed to load (loadFailed)
const useLayerSourceIds = ({
    resource,
    select,
    set,
    saveErrorMessage,
    loadErrorMessage,
}) => {
    const engine = useDataEngine()
    const dispatch = useDispatch()
    const ids = useSelector((state) => select(state)?.ids)
    const saveErrorAlert = useAlert(saveErrorMessage, ALERT_CRITICAL)
    const loadErrorAlert = useAlert(loadErrorMessage, ALERT_CRITICAL)

    // Shown at once, undone if saving fails
    const changeIds = useCallback(
        (getIds) =>
            dispatch((dispatch, getState) => {
                const current = select(getState())
                if (!current) {
                    return
                }
                if (current.loadFailed) {
                    loadErrorAlert.show()
                    return
                }
                dispatch(set({ ...current, ids: getIds(current.ids) }))
                const queue = saveQueues.get(resource) ?? Promise.resolve()
                saveQueues.set(
                    resource,
                    queue.then(() =>
                        saveIds({
                            engine,
                            resource,
                            select,
                            set,
                            dispatch,
                            getState,
                            onError: saveErrorAlert.show,
                        })
                    )
                )
            }),
        [
            engine,
            dispatch,
            resource,
            select,
            set,
            saveErrorAlert,
            loadErrorAlert,
        ]
    )

    return { ids, changeIds }
}

export default useLayerSourceIds
