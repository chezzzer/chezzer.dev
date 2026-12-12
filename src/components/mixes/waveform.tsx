"use client"

import {
    useEffect,
    useRef,
    type CSSProperties,
    type KeyboardEvent,
    type PointerEvent,
} from "react"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { formatTimestamp } from "~/lib/format"
import { cn } from "~/lib/utils"

const keyStep = 10

export default function Waveform({
    src,
    compact,
}: {
    src: string
    compact?: boolean
}) {
    const { tracklist, trackIndex, duration, seek, preview, now, onTime } =
        useMixPlayer()
    const bar = useRef<HTMLDivElement>(null)

    useEffect(
        () =>
            onTime((seconds) => {
                const node = bar.current
                if (!node) return
                const progress = Math.min(1, seconds / duration)
                node.style.setProperty("--progress", String(progress))
                node.setAttribute("aria-valuenow", String(Math.floor(seconds)))
                node.setAttribute("aria-valuetext", formatTimestamp(seconds))
            }),
        [onTime, duration]
    )

    const ratioAt = (event: PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect()
        const ratio = (event.clientX - box.left) / box.width
        return Math.min(1, Math.max(0, ratio))
    }

    const press = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        preview(ratioAt(event) * duration)
    }

    const move = (event: PointerEvent<HTMLDivElement>) => {
        const ratio = ratioAt(event)
        event.currentTarget.style.setProperty("--hover", String(ratio))
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            preview(ratio * duration)
        }
    }

    const release = (event: PointerEvent<HTMLDivElement>) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        event.currentTarget.releasePointerCapture(event.pointerId)
        seek(ratioAt(event) * duration, { play: true })
        preview(null)
    }

    const cancel = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.style.removeProperty("--hover")
        if (event.type === "pointercancel") preview(null)
    }

    const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
        const targets: Record<string, number> = {
            ArrowRight: now() + keyStep,
            ArrowUp: now() + keyStep,
            ArrowLeft: now() - keyStep,
            ArrowDown: now() - keyStep,
            Home: 0,
            End: duration,
        }
        const target = targets[event.key]
        if (target === undefined) return
        event.preventDefault()
        seek(target)
    }

    return (
        <div>
            <div
                ref={bar}
                role="slider"
                tabIndex={0}
                aria-label="seek"
                aria-valuemin={0}
                aria-valuemax={Math.floor(duration)}
                aria-valuenow={0}
                onPointerDown={press}
                onPointerMove={move}
                onPointerUp={release}
                onPointerLeave={cancel}
                onPointerCancel={cancel}
                onKeyDown={nudge}
                className={cn(
                    "relative cursor-pointer touch-pan-y",
                    compact ? "h-6 md:h-9" : "h-14"
                )}
                style={{ "--waveform": `url("${src}")` } as CSSProperties}
            >
                <div className="absolute inset-0 bg-text-faint waveform-bars" />
                <div className="absolute inset-0 bg-text-muted waveform-bars [clip-path:inset(0_calc(100%-var(--hover,0)*100%)_0_0)]" />
                <div className="absolute inset-0 bg-ember waveform-bars [clip-path:inset(0_calc(100%-var(--progress,0)*100%)_0_0)]" />
            </div>
            {!compact && (
                <div aria-hidden className="relative mt-1 h-1.5">
                    {tracklist.map((track, index) => (
                        <span
                            key={`${track.at} ${track.artist} ${track.title}`}
                            className={cn(
                                "absolute top-0 h-full w-px",
                                index === trackIndex
                                    ? "bg-text"
                                    : "bg-line-strong"
                            )}
                            style={{ left: `${(track.at / duration) * 100}%` }}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
