import { useSyncExternalStore } from "react"

const tick = 30_000

function subscribe(notify: () => void) {
    const timer = setInterval(notify, tick)
    return () => clearInterval(timer)
}

const read = () => Math.floor(Date.now() / tick) * tick
const onServer = () => null

export function useNow() {
    return useSyncExternalStore<number | null>(subscribe, read, onServer)
}
