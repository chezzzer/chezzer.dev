"use client"

import { useEffect, useState, type RefObject } from "react"
import ElapsedTime from "~/components/mixes/elapsed-time"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import NowPlaying from "~/components/mixes/now-playing"
import PlayButton from "~/components/mixes/play-button"
import Waveform from "~/components/mixes/waveform"
import { formatTimestamp } from "~/lib/format"
import { cn } from "~/lib/utils"

const navHeight = 64

export default function StickyTransport({
    after,
    waveform,
}: {
    after: RefObject<HTMLElement | null>
    waveform: string
}) {
    const { duration } = useMixPlayer()
    const [shown, setShown] = useState(false)

    useEffect(() => {
        if (!after.current) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry) return
                const above = entry.boundingClientRect.top < navHeight
                setShown(above && !entry.isIntersecting)
            },
            { rootMargin: `-${navHeight}px 0px 0px` }
        )
        observer.observe(after.current)
        return () => observer.disconnect()
    }, [after])

    return (
        <div
            inert={!shown}
            className={cn(
                "pointer-events-none fixed inset-x-0 top-0 z-30 bg-linear-to-b from-ink from-80% to-transparent pt-18 pb-8 transition duration-300 ease-out motion-reduce:transition-none",
                !shown && "-translate-y-4 opacity-0"
            )}
        >
            <div className="site-container">
                <div className="pointer-events-auto flex h-16 items-center gap-4 rounded-full bg-surface-1 pr-6 pl-3 embossed">
                    <PlayButton compact />
                    <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 md:grid-cols-[16rem_minmax(0,1fr)_auto] md:gap-x-6">
                        <NowPlaying />
                        <p className="w-11 text-right label whitespace-nowrap tabular-nums md:order-last md:w-26">
                            <ElapsedTime />
                            <span className="hidden text-text-faint md:inline">
                                {" "}
                                / {formatTimestamp(duration)}
                            </span>
                        </p>
                        <div className="col-span-2 md:col-span-1">
                            <Waveform src={waveform} compact />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
