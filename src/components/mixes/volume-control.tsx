"use client"

import {
    SpeakerHighIcon,
    SpeakerLowIcon,
    SpeakerXIcon,
} from "@phosphor-icons/react"
import { useMixPlayer } from "~/components/mixes/mix-player-context"

const quietBelow = 0.5

export default function VolumeControl() {
    const { volume, muted, setVolume, toggleMute } = useMixPlayer()
    const Icon = muted
        ? SpeakerXIcon
        : volume < quietBelow
          ? SpeakerLowIcon
          : SpeakerHighIcon

    return (
        <div className="group relative flex h-14 shrink-0 items-center">
            <div className="absolute right-full hidden h-full items-center bg-ink pr-1 pl-4 group-focus-within:flex [@media(hover:hover)]:group-hover:flex">
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(event) => setVolume(Number(event.target.value))}
                    aria-label="volume"
                    className="h-1 w-24 cursor-pointer accent-text"
                />
            </div>
            <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "unmute" : "mute"}
                aria-pressed={muted}
                className="flex h-10 w-10 cursor-pointer items-center justify-center text-text-muted transition-colors hover:text-text"
            >
                <Icon size={22} />
            </button>
        </div>
    )
}
