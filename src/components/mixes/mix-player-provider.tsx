"use client"

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react"
import type YoutubeVideoElement from "youtube-video-element"
import {
    MixPlayerContext,
    type MixPlayer,
    type TimeListener,
} from "~/components/mixes/mix-player-context"
import { trackIndexAt, type Track } from "~/lib/mixes"

const volumeKey = "mix-volume"
const blockedAfter = 2000
const seekSettle = 2000
const seekTolerance = 2
const haveMetadata = 1

export default function MixPlayerProvider({
    tracklist,
    duration: listedDuration,
    children,
}: {
    tracklist: Track[]
    duration: number
    children: ReactNode
}) {
    const element = useRef<YoutubeVideoElement | null>(null)
    const listeners = useRef(new Set<TimeListener>())
    const pendingSeek = useRef<{ target: number; until: number } | null>(null)
    const previewTime = useRef<number | null>(null)
    const blockedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const resumeAt = useRef<number | null>(null)
    const wasMuted = useRef(false)

    const [attached, setAttached] = useState(false)
    const [duration, setDuration] = useState(listedDuration)
    const [trackIndex, setTrackIndex] = useState(() =>
        trackIndexAt(tracklist, 0)
    )
    const [playing, setPlaying] = useState(false)
    const [loading, setLoading] = useState(false)
    const [blocked, setBlocked] = useState(false)
    const [volume, setVolumeLevel] = useState(1)
    const [muted, setMuted] = useState(false)

    const attach = useCallback((node: YoutubeVideoElement | null) => {
        const previous = element.current
        if (previous && !node) {
            if (previous.readyState >= haveMetadata) {
                resumeAt.current ??= previous.currentTime || null
            }
            pendingSeek.current = null
            previewTime.current = null
            setPlaying(false)
            setLoading(false)
            setBlocked(false)
        }
        element.current = node
        setAttached(node !== null)
    }, [])

    const now = useCallback(() => {
        if (previewTime.current !== null) return previewTime.current
        if (resumeAt.current !== null) return resumeAt.current
        const actual = element.current?.currentTime ?? 0
        const pending = pendingSeek.current
        if (!pending) return actual
        const settled =
            Math.abs(actual - pending.target) < seekTolerance ||
            performance.now() > pending.until
        if (!settled) return pending.target
        pendingSeek.current = null
        return actual
    }, [])

    const publish = useCallback(() => {
        const seconds = now()
        listeners.current.forEach((listener) => listener(seconds))
        setTrackIndex(trackIndexAt(tracklist, seconds))
    }, [now, tracklist])

    const onTime = useCallback(
        (listener: TimeListener) => {
            listeners.current.add(listener)
            listener(now())
            return () => {
                listeners.current.delete(listener)
            }
        },
        [now]
    )

    const clearBlockedTimer = useCallback(() => {
        if (blockedTimer.current) clearTimeout(blockedTimer.current)
        blockedTimer.current = null
    }, [])

    const requestPlay = useCallback(() => {
        const player = element.current
        if (!player) return
        setLoading(true)
        setBlocked(false)
        void player.play()

        const check = () => {
            if (player.readyState < haveMetadata) {
                blockedTimer.current = setTimeout(check, blockedAfter)
                return
            }
            if (!player.paused) return
            setBlocked(true)
            setLoading(false)
        }
        clearBlockedTimer()
        blockedTimer.current = setTimeout(check, blockedAfter)
    }, [clearBlockedTimer])

    const seek = useCallback(
        (seconds: number, options?: { play?: boolean }) => {
            const player = element.current
            if (!player) return
            resumeAt.current = null
            const target = Math.min(Math.max(0, seconds), duration - 1)
            pendingSeek.current = {
                target,
                until: performance.now() + seekSettle,
            }
            player.currentTime = target
            if (options?.play && player.paused) requestPlay()
            publish()
        },
        [duration, publish, requestPlay]
    )

    const toggle = useCallback(() => {
        const player = element.current
        if (!player) return
        if (!player.paused) void player.pause()
        else if (resumeAt.current === null) requestPlay()
        else seek(resumeAt.current, { play: true })
    }, [requestPlay, seek])

    const preview = useCallback(
        (seconds: number | null) => {
            previewTime.current = seconds
            publish()
        },
        [publish]
    )

    const setVolume = useCallback((level: number) => {
        const player = element.current
        if (!player) return
        player.volume = level
        if (level > 0) {
            player.muted = false
            wasMuted.current = false
        }
        setVolumeLevel(level)
        setMuted(level === 0)
        localStorage.setItem(volumeKey, String(level))
    }, [])

    const toggleMute = useCallback(() => {
        const player = element.current
        if (!player) return
        const next = !player.muted
        player.muted = next
        wasMuted.current = next
        setMuted(next)
    }, [])

    useEffect(() => {
        const player = element.current
        if (!attached || !player) return

        const saved = localStorage.getItem(volumeKey)
        if (saved !== null) player.volume = Number(saved)
        if (wasMuted.current) player.muted = true

        const syncDuration = () => {
            if (player.duration > 0) setDuration(player.duration)
        }
        const syncVolume = () => {
            setVolumeLevel(player.volume)
            setMuted(player.muted || player.volume === 0)
        }
        const started = () => {
            clearBlockedTimer()
            setBlocked(false)
            setLoading(false)
            setPlaying(true)
            syncDuration()
            if (resumeAt.current !== null) seek(resumeAt.current)
        }
        const stopped = () => {
            setLoading(false)
            setPlaying(false)
            publish()
        }
        const handlers: [string, () => void][] = [
            ["loadedmetadata", syncDuration],
            ["durationchange", syncDuration],
            ["playing", started],
            ["pause", stopped],
            ["ended", stopped],
            ["volumechange", syncVolume],
            ["seeking", publish],
            ["seeked", publish],
            ["timeupdate", publish],
        ]

        handlers.forEach(([name, handler]) =>
            player.addEventListener(name, handler)
        )
        return () => {
            handlers.forEach(([name, handler]) =>
                player.removeEventListener(name, handler)
            )
            clearBlockedTimer()
        }
    }, [attached, clearBlockedTimer, publish, seek])

    useEffect(() => {
        if (!playing) return
        let frame = requestAnimationFrame(function tick() {
            publish()
            frame = requestAnimationFrame(tick)
        })
        return () => cancelAnimationFrame(frame)
    }, [playing, publish])

    const player = useMemo<MixPlayer>(
        () => ({
            tracklist,
            duration,
            trackIndex,
            playing,
            loading,
            blocked,
            volume,
            muted,
            attach,
            toggle,
            seek,
            preview,
            now,
            onTime,
            setVolume,
            toggleMute,
        }),
        [
            tracklist,
            duration,
            trackIndex,
            playing,
            loading,
            blocked,
            volume,
            muted,
            attach,
            toggle,
            seek,
            preview,
            now,
            onTime,
            setVolume,
            toggleMute,
        ]
    )

    return <MixPlayerContext value={player}>{children}</MixPlayerContext>
}
