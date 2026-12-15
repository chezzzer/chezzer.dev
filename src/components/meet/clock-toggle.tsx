"use client"

import { cn } from "~/lib/utils"

const options = [
    { hour12: true, label: "12h" },
    { hour12: false, label: "24h" },
]

export default function ClockToggle({
    hour12,
    onChange,
}: {
    hour12: boolean
    onChange: (hour12: boolean) => void
}) {
    return (
        <div
            role="group"
            aria-label="Clock"
            className="flex gap-0.5 rounded-full bg-surface-1 p-1 embossed"
        >
            {options.map((option) => (
                <button
                    key={option.label}
                    type="button"
                    aria-pressed={hour12 === option.hour12}
                    onClick={() => onChange(option.hour12)}
                    className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                        hour12 === option.hour12
                            ? "bg-ink text-text debossed"
                            : "text-text-muted hover:text-text"
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}
