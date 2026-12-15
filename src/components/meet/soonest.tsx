"use client"

import { cn } from "~/lib/utils"

export default function Soonest({
    picks,
    picked,
    onPick,
}: {
    picks: { at: number; label: string }[]
    picked: number | null
    onPick: (at: number) => void
}) {
    return (
        <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-xs text-text-muted">soonest</span>
            {picks.length === 0 && (
                <span className="text-sm text-text-faint">
                    nothing free in the next two weeks
                </span>
            )}
            {picks.map(({ at, label }) => (
                <button
                    key={at}
                    type="button"
                    aria-pressed={picked === at}
                    onClick={() => onPick(at)}
                    className={cn(
                        "rounded-full px-4 py-2 text-sm text-text lowercase tabular-nums transition-colors",
                        picked === at
                            ? "bg-ink debossed"
                            : "bg-surface-1 embossed hover:bg-surface-2"
                    )}
                >
                    {label}
                </button>
            ))}
        </div>
    )
}
