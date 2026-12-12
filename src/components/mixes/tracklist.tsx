"use client"

import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { formatTimestamp } from "~/lib/format"
import { cn } from "~/lib/utils"

export default function Tracklist() {
    const { tracklist, trackIndex, seek } = useMixPlayer()

    return (
        <ol>
            {tracklist.map((track, index) => {
                const current = index === trackIndex
                return (
                    <li
                        key={`${track.at} ${track.artist} ${track.title}`}
                        className="border-t border-line first:border-t-0"
                    >
                        <button
                            type="button"
                            onClick={() => seek(track.at, { play: true })}
                            aria-current={current ? "true" : undefined}
                            className={cn(
                                "group grid w-full cursor-pointer grid-cols-[3.5rem_1fr] items-baseline gap-4 px-6 py-3 text-left transition-colors hover:bg-surface-1",
                                current && "bg-surface-1"
                            )}
                        >
                            <span
                                className={cn(
                                    "font-mono text-sm tabular-nums group-hover:text-text",
                                    current ? "text-text" : "text-text-muted"
                                )}
                            >
                                {formatTimestamp(track.at)}
                            </span>
                            <span
                                className={cn(
                                    "text-sm leading-6",
                                    current ? "text-text" : "text-text-muted"
                                )}
                            >
                                {track.artist && (
                                    <span className="text-text-faint">
                                        {track.artist}{" "}
                                    </span>
                                )}
                                {track.title}
                            </span>
                        </button>
                    </li>
                )
            })}
        </ol>
    )
}
