"use client"

import { useRef } from "react"
import ElapsedTime from "~/components/mixes/elapsed-time"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import PlayButton from "~/components/mixes/play-button"
import StickyTransport from "~/components/mixes/sticky-transport"
import VolumeControl from "~/components/mixes/volume-control"
import Waveform from "~/components/mixes/waveform"
import { formatTimestamp } from "~/lib/format"

export default function MixTransport({ waveform }: { waveform: string }) {
    const { duration } = useMixPlayer()
    const transport = useRef<HTMLDivElement>(null)

    return (
        <>
            <div ref={transport} className="flex items-start gap-4">
                <PlayButton />
                <div className="min-w-0 flex-1">
                    <Waveform src={waveform} />
                    <div className="mt-1 flex justify-between">
                        <ElapsedTime />
                        <span className="label tabular-nums">
                            {formatTimestamp(duration)}
                        </span>
                    </div>
                </div>
                <VolumeControl />
            </div>
            <StickyTransport after={transport} waveform={waveform} />
        </>
    )
}
