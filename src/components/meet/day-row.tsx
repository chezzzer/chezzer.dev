"use client"

import { useState } from "react"
import { freeRanges, snap, step, type Day, type Segment } from "~/lib/meet"
import { dayIn, rangeIn, timeIn } from "~/lib/meet-format"
import { site } from "~/lib/site"
import { cn } from "~/lib/utils"

type Pointer = { clientX: number; currentTarget: HTMLElement }
type Hover = { at: number; free: boolean }

function timeUnder(segment: Segment, { clientX, currentTarget }: Pointer) {
    const box = currentTarget.getBoundingClientRect()
    const across = (clientX - box.left) / box.width
    const ratio = Math.min(Math.max(across, 0), 0.999)
    return snap(
        segment.span,
        segment.start + ratio * (segment.end - segment.start)
    )
}

export default function DayRow({
    day,
    name,
    date,
    zone,
    homeZone,
    hour12,
    now,
    picked,
    onPick,
}: {
    day: Day
    name: string
    date?: string
    zone: string
    homeZone: string
    hour12: boolean
    now: number
    picked: number | null
    onPick: (at: number) => void
}) {
    const [hover, setHover] = useState<Hover | null>(null)
    const length = day.end - day.start
    const offset = (at: number) => `${((at - day.start) / length) * 100}%`
    const place = (from: number, to: number) => {
        const start = Math.max(from, day.start)
        const end = Math.min(to, day.end)
        return {
            left: offset(start),
            width: `${((end - start) / length) * 100}%`,
        }
    }
    const slotHere = (at: number | null): at is number =>
        at !== null && at < day.end && at + step > day.start

    const ranges = freeRanges(day)
    const summary = ranges
        .map((range) => rangeIn(zone, range.start, range.end, hour12))
        .join(", ")
    const both = (at: number) =>
        zone === homeZone
            ? timeIn(zone, at, hour12)
            : `${timeIn(zone, at, hour12)} for you, ${timeIn(homeZone, at, hour12)} ${dayIn(homeZone, at).split(" ")[0]} for ${site.name}`
    const hovered =
        hover && `${both(hover.at)}${hover.free ? "" : ", not free"}`

    const hoverUnder = ({ clientX, currentTarget }: Pointer): Hover => {
        const box = currentTarget.getBoundingClientRect()
        const across = (clientX - box.left) / box.width
        const raw = day.start + Math.min(Math.max(across, 0), 0.999) * length
        const segment = day.segments.find(
            (item) => raw >= item.start && raw < item.end
        )
        return segment
            ? { at: snap(segment.span, raw), free: true }
            : {
                  at: day.start + Math.floor((raw - day.start) / step) * step,
                  free: false,
              }
    }

    return (
        <div className="bg-ink px-4 py-3 sm:px-5">
            <div className="flex items-baseline justify-between gap-4">
                <p
                    className={cn(
                        "shrink-0 text-sm font-medium",
                        ranges.length ? "text-text" : "text-text-faint"
                    )}
                >
                    {name}
                    {date && (
                        <span className="ml-2 font-normal text-text-faint">
                            {date}
                        </span>
                    )}
                </p>
                <p
                    className={cn(
                        "truncate text-xs text-text-muted tabular-nums sm:text-sm",
                        hover?.free && "text-text",
                        !ranges.length && "text-text-faint"
                    )}
                >
                    {hovered ?? (summary || "nothing free")}
                </p>
            </div>
            <div
                role="group"
                aria-label={`free times ${name}`}
                onPointerMove={(event) => {
                    if (event.pointerType !== "mouse") return
                    const next = hoverUnder(event)
                    setHover((current) =>
                        current?.at === next.at && current.free === next.free
                            ? current
                            : next
                    )
                }}
                onPointerLeave={() => setHover(null)}
                className="relative mt-2 h-8 bg-surface-1 debossed"
            >
                {now > day.start && now < day.end && (
                    <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 border-r border-text-muted bg-ink/60"
                        style={{ width: offset(now) }}
                    />
                )}
                {day.marks.map((mark) => (
                    <span
                        key={mark}
                        aria-hidden
                        className="absolute inset-y-0 w-px bg-line"
                        style={{ left: offset(mark) }}
                    />
                ))}
                {day.segments.map((segment) => (
                    <button
                        key={segment.start}
                        type="button"
                        aria-label={`free ${rangeIn(zone, segment.start, segment.end, hour12)} ${name}${segment.late ? ", late for you" : ""}`}
                        onClick={(event) =>
                            onPick(
                                event.detail === 0
                                    ? snap(segment.span, segment.start)
                                    : timeUnder(segment, event)
                            )
                        }
                        className={cn(
                            "absolute inset-y-0 cursor-pointer transition-colors",
                            segment.late
                                ? "bg-moss/25 hover:bg-moss/35"
                                : "bg-moss/75 hover:bg-moss"
                        )}
                        style={place(segment.start, segment.end)}
                    />
                ))}
                {hover?.free && slotHere(hover.at) && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 bg-text/80"
                        style={place(hover.at, hover.at + step)}
                    />
                )}
                {slotHere(picked) && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute -inset-y-1 min-w-1.5 bg-ember shadow-[0_0_12px] shadow-ember/50"
                        style={place(picked, picked + step)}
                    />
                )}
            </div>
        </div>
    )
}
