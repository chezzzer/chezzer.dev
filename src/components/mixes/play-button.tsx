"use client"

import { CircleNotchIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { cn } from "~/lib/utils"

export default function PlayButton({ compact }: { compact?: boolean }) {
    const { playing, loading, toggle } = useMixPlayer()
    const size = compact ? 18 : 22

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "pause" : "play"}
            className={cn(
                "flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-text text-ink transition-transform hover:scale-105 active:scale-95",
                compact ? "h-10 w-10" : "h-14 w-14"
            )}
        >
            {loading ? (
                <CircleNotchIcon
                    size={size}
                    weight="bold"
                    className="animate-spin"
                />
            ) : playing ? (
                <PauseIcon size={size} weight="fill" />
            ) : (
                <PlayIcon size={size} weight="fill" />
            )}
        </button>
    )
}
