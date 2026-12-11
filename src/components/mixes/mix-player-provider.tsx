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
import { savedProgress, storeProgress } from "~/lib/mix-progress"
import { trackIndexAt, type Track } from "~/lib/mixes"

const volumeKey = "mix-volume"
const blockedAfter = 2000
const seekSettle = 2000
const seekTolerance = 2
const saveEvery = 5000
const haveMetadata = 1

export default function MixPlayerProvider({
    slug,
    tracklist,
    duration: listedDuration,
    children,
}: {
    slug: string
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

    const save = useCallback(() => {
        const player = element.current
        if (!player || player.readyState < haveMetadata) return
        const seconds = now()
        if (seconds >= 1) storeProgress(slug, seconds, listedDuration)
    }, [listedDuration, now, slug])

    const attach = useCallback(
        (node: YoutubeVideoElement | null) => {
            if (element.current && !node) {
                save()
                pendingSeek.current = null
                previewTime.current = null
                setPlaying(false)
                setLoading(false)
                setBlocked(false)
            }
            resumeAt.current = savedProgress(slug)
            element.current = node
            setAttached(node !== null)
        },
        [save, slug]
    )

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
            storeProgress(slug, target, listedDuration)
            if (options?.play && player.paused) requestPlay()
            publish()
        },
        [duration, listedDuration, publish, requestPlay, slug]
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
            save()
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
        window.addEventListener("pagehide", save)
        publish()
        return () => {
            handlers.forEach(([name, handler]) =>
                player.removeEventListener(name, handler)
            )
            window.removeEventListener("pagehide", save)
            clearBlockedTimer()
        }
    }, [attached, clearBlockedTimer, publish, save, seek])

    useEffect(() => {
        if (element.current) return
        resumeAt.current = savedProgress(slug)
        publish()
    }, [publish, slug])

    useEffect(() => {
        if (!playing) return
        let frame = requestAnimationFrame(function tick() {
            publish()
            frame = requestAnimationFrame(tick)
        })
        const timer = setInterval(save, saveEvery)
        return () => {
            cancelAnimationFrame(frame)
            clearInterval(timer)
        }
    }, [playing, publish, save])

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
