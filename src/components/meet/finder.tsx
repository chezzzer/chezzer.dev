"use client"

import { useState } from "react"
import { PanelGrid } from "~/components/layout/panel-grid"
import ClockToggle from "~/components/meet/clock-toggle"
import DayRow from "~/components/meet/day-row"
import FinderPlaceholder from "~/components/meet/finder-placeholder"
import HourAxis from "~/components/meet/hour-axis"
import Legend from "~/components/meet/legend"
import PickedTime from "~/components/meet/picked-time"
import Soonest from "~/components/meet/soonest"
import { useClientValue } from "~/components/meet/use-client-value"
import { useNow } from "~/components/meet/use-now"
import ZoneSelect from "~/components/meet/zone-select"
import {
    daysFor,
    freeSpans,
    soonest,
    spanOf,
    type Availability,
    type Day,
} from "~/lib/meet"
import { dayIn, timeIn } from "~/lib/meet-format"

const relative = ["today", "tomorrow"]

const readZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

const readHour12 = () =>
    new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions()
        .hour12 ?? true

function readLinked() {
    const seconds = Number(new URLSearchParams(window.location.search).get("t"))
    return Number.isInteger(seconds) && seconds > 0 ? seconds * 1000 : null
}

function dateOf(zone: string, day: Day) {
    return dayIn(zone, (day.start + day.end) / 2)
}

export default function Finder({
    availability,
}: {
    availability: Availability
}) {
    const now = useNow()
    const deviceZone = useClientValue(readZone)
    const deviceClock = useClientValue(readHour12)
    const linked = useClientValue(readLinked)
    const [zoneChoice, setZoneChoice] = useState<string>()
    const [clockChoice, setClockChoice] = useState<boolean>()
    const [choice, setChoice] = useState<number | null>()

    const zone = zoneChoice ?? deviceZone
    const hour12 = clockChoice ?? deviceClock

    if (now === null || zone === null || hour12 === null) {
        return <FinderPlaceholder />
    }

    const homeZone = availability.timeZone
    const spans = freeSpans(availability, now)
    const days = daysFor(zone, spans, now)
    const wanted = choice === undefined ? linked : choice
    const span = wanted === null ? undefined : spanOf(spans, wanted)
    const pick = wanted !== null && span ? { at: wanted, span } : null
    const stale = choice === undefined && linked !== null && !pick

    const nameOf = (day: Day, index: number) =>
        relative[index] ?? dateOf(zone, day)

    const picks = soonest(days).map((at) => {
        const index = days.findIndex((day) => at >= day.start && at < day.end)
        const day = days[index]
        const name = day ? nameOf(day, index) : dayIn(zone, at)
        return { at, label: `${name} ${timeIn(zone, at, hour12)}` }
    })

    return (
        <div className="mt-12 grid gap-10 lowercase lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
            <div className="min-w-0">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <ZoneSelect value={zone} onChange={setZoneChoice} />
                    <ClockToggle hour12={hour12} onChange={setClockChoice} />
                </div>
                <Soonest
                    picks={picks}
                    picked={pick?.at ?? null}
                    onPick={setChoice}
                />
                {stale && (
                    <p className="mt-4 text-sm text-text-muted" role="status">
                        the time in that link isn&apos;t free any more
                    </p>
                )}
                <HourAxis hour12={hour12} />
                <PanelGrid columns={1} className="mt-2">
                    {days.map((day, index) => (
                        <DayRow
                            key={day.start}
                            day={day}
                            name={nameOf(day, index)}
                            date={
                                relative[index] ? dateOf(zone, day) : undefined
                            }
                            zone={zone}
                            homeZone={homeZone}
                            hour12={hour12}
                            now={now}
                            picked={pick?.at ?? null}
                            onPick={setChoice}
                        />
                    ))}
                </PanelGrid>
                <Legend hour12={hour12} />
            </div>
            <PickedTime
                pick={pick}
                zone={zone}
                homeZone={homeZone}
                hour12={hour12}
                onPick={setChoice}
            />
        </div>
    )
}
