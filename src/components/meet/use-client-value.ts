import { useSyncExternalStore } from "react"

const subscribe = () => () => undefined
const onServer = () => null

export function useClientValue<T extends string | number | boolean>(
    read: () => T | null
) {
    return useSyncExternalStore<T | null>(subscribe, read, onServer)
}
