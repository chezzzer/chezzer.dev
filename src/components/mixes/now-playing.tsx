"use client"

import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { trackName } from "~/lib/mixes"

function position(value: number) {
    return String(value).padStart(2, "0")
}

export default function NowPlaying() {
    const { tracklist, trackIndex, blocked } = useMixPlayer()
    const track = tracklist[trackIndex]

    if (blocked) {
        return <p className="label text-ember">tap the video to start</p>
    }
    if (!track) return null

    return (
        <p className="flex items-baseline gap-3">
            <span className="shrink-0 label tabular-nums">
                {position(trackIndex + 1)} / {position(tracklist.length)}
            </span>
            <span className="truncate font-mono text-sm text-text">
                {trackName(track)}
            </span>
        </p>
    )
}
