import { createContext, use } from "react"
import type YoutubeVideoElement from "youtube-video-element"
import { type Track } from "~/lib/mixes"

export type TimeListener = (seconds: number) => void

export type MixPlayer = {
    tracklist: Track[]
    duration: number
    trackIndex: number
    playing: boolean
    loading: boolean
    blocked: boolean
    volume: number
    muted: boolean
    attach: (element: YoutubeVideoElement | null) => void
    toggle: () => void
    seek: (seconds: number, options?: { play?: boolean }) => void
    preview: (seconds: number | null) => void
    now: () => number
    onTime: (listener: TimeListener) => () => void
    setVolume: (volume: number) => void
    toggleMute: () => void
}

export const MixPlayerContext = createContext<MixPlayer | null>(null)

export function useMixPlayer() {
    const player = use(MixPlayerContext)
    if (!player) throw new Error("useMixPlayer needs a MixPlayerProvider")
    return player
}
