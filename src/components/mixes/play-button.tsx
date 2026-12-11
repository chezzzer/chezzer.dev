"use client"

import { CircleNotchIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { useMixPlayer } from "~/components/mixes/mix-player-context"

export default function PlayButton() {
    const { playing, loading, toggle } = useMixPlayer()

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "pause" : "play"}
            className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-text text-ink transition-transform hover:scale-105 active:scale-95"
        >
            {loading ? (
                <CircleNotchIcon
                    size={22}
                    weight="bold"
                    className="animate-spin"
                />
            ) : playing ? (
                <PauseIcon size={22} weight="fill" />
            ) : (
                <PlayIcon size={22} weight="fill" />
            )}
        </button>
    )
}
