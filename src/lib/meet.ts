import { TZDateMini } from "@date-fns/tz"

export const dayKeys = [
    "sun",
    "mon",
    "tue",
    "wed",
    "thu",
    "fri",
    "sat",
] as const

export type DayKey = (typeof dayKeys)[number]
export type Hours = [string, string]
export type Block = { date: string } | { from: string; to: string }

export type Availability = {
    timeZone: string
    weekly: Record<DayKey, Hours[]>
    blocked: Block[]
}

export type Span = { start: number; end: number }
export type Segment = Span & { late: boolean; span: Span }
export type Day = Span & { marks: number[]; segments: Segment[] }

const minute = 60_000
const hour = 60 * minute

export const step = 30 * minute
export const notice = 2 * hour
export const daysShown = 14
export const wakeHour = 7
export const sleepHour = 23

export function instantAt(
    zone: string,
    year: number,
    month: number,
    day: number,
    hours = 0,
    minutes = 0
) {
    return new TZDateMini(year, month - 1, day, hours, minutes, zone).getTime()
}

export function clockIn(zone: string, at: number) {
    const date = new TZDateMini(at, zone)
    return {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: date.getHours(),
    }
}

function calendarDay(year: number, month: number, day: number) {
    const date = new Date(Date.UTC(year, month - 1, day))
    return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        key: dayKeys[date.getUTCDay()] ?? "sun",
    }
}

function parseClock(value: string) {
    const [hours = 0, minutes = 0] = value.split(":").map(Number)
    return { hours, minutes }
}

function parseDate(value: string) {
    const [year = 0, month = 1, day = 1] = value.split("-").map(Number)
    return { year, month, day }
}

function parseStamp(zone: string, value: string) {
    const [date = "", time = "00:00"] = value.split("T")
    const { year, month, day } = parseDate(date)
    const { hours, minutes } = parseClock(time)
    return instantAt(zone, year, month, day, hours, minutes)
}

function weeklySpans(
    { timeZone, weekly }: Availability,
    from: number,
    until: number
) {
    const first = clockIn(timeZone, from)
    const count = Math.ceil((until - from) / (24 * hour)) + 2

    return Array.from({ length: count }, (_, index) =>
        calendarDay(first.year, first.month, first.day + index - 1)
    ).flatMap(({ year, month, day, key }) =>
        weekly[key].map(([opens, closes]): Span => {
            const open = parseClock(opens)
            const close = parseClock(closes)
            const overnight =
                close.hours * 60 + close.minutes <=
                open.hours * 60 + open.minutes
            const last = calendarDay(year, month, overnight ? day + 1 : day)
            return {
                start: instantAt(
                    timeZone,
                    year,
                    month,
                    day,
                    open.hours,
                    open.minutes
                ),
                end: instantAt(
                    timeZone,
                    last.year,
                    last.month,
                    last.day,
                    close.hours,
                    close.minutes
                ),
            }
        })
    )
}

function blockSpans({ timeZone, blocked }: Availability) {
    return blocked.map((block): Span => {
        if ("date" in block) {
            const { year, month, day } = parseDate(block.date)
            const next = calendarDay(year, month, day + 1)
            return {
                start: instantAt(timeZone, year, month, day),
                end: instantAt(timeZone, next.year, next.month, next.day),
            }
        }
        return {
            start: parseStamp(timeZone, block.from),
            end: parseStamp(timeZone, block.to),
        }
    })
}

function without(span: Span, blocks: Span[]) {
    return blocks.reduce<Span[]>(
        (pieces, block) =>
            pieces.flatMap((piece) =>
                block.end <= piece.start || block.start >= piece.end
                    ? [piece]
                    : [
                          { start: piece.start, end: block.start },
                          { start: block.end, end: piece.end },
                      ].filter((part) => part.end > part.start)
            ),
        [span]
    )
}

export function freeSpans(
    availability: Availability,
    now: number,
    days = daysShown
) {
    const earliest = now + notice
    const blocks = blockSpans(availability)

    return weeklySpans(availability, now, now + (days + 1) * 24 * hour)
        .flatMap((span) => without(span, blocks))
        .map((span): Span => {
            const skipped = Math.ceil((earliest - span.start) / step)
            return {
                start: span.start + Math.max(0, skipped) * step,
                end: span.end,
            }
        })
        .filter((span) => span.end - span.start >= step)
        .sort((a, b) => a.start - b.start)
}

export function daysFor(
    zone: string,
    spans: Span[],
    now: number,
    count = daysShown
) {
    const today = clockIn(zone, now)

    return Array.from({ length: count }, (_, index): Day => {
        const date = calendarDay(today.year, today.month, today.day + index)
        const next = calendarDay(date.year, date.month, date.day + 1)
        const at = (hours: number) =>
            instantAt(zone, date.year, date.month, date.day, hours)
        const start = at(0)
        const end = instantAt(zone, next.year, next.month, next.day)
        const wake = at(wakeHour)
        const sleep = at(sleepHour)

        const segments = spans.flatMap((span) => {
            const from = Math.max(span.start, start)
            const to = Math.min(span.end, end)
            if (to <= from) return []
            return [
                { start: from, end: Math.min(to, wake), late: true, span },
                {
                    start: Math.max(from, wake),
                    end: Math.min(to, sleep),
                    late: false,
                    span,
                },
                { start: Math.max(from, sleep), end: to, late: true, span },
            ].filter((segment) => segment.end > segment.start)
        })

        return { start, end, marks: [at(6), at(12), at(18)], segments }
    })
}

export function freeRanges(day: Day) {
    return day.segments.reduce<Span[]>((ranges, { start, end }) => {
        const last = ranges.at(-1)
        return last?.end === start
            ? [...ranges.slice(0, -1), { start: last.start, end }]
            : [...ranges, { start, end }]
    }, [])
}

function slotCount(span: Span) {
    return Math.floor((span.end - span.start) / step)
}

export function snap(span: Span, at: number) {
    const index = Math.floor((at - span.start) / step)
    const last = slotCount(span) - 1
    return span.start + Math.min(Math.max(index, 0), last) * step
}

export function spanOf(spans: Span[], at: number) {
    return spans.find(
        (span) =>
            at >= span.start &&
            at + step <= span.end &&
            (at - span.start) % step === 0
    )
}

export function isLate(zone: string, at: number) {
    const { hour: clock } = clockIn(zone, at)
    return clock < wakeHour || clock >= sleepHour
}

export function soonest(days: Day[], count = 3) {
    const seen = new Set<Span>()
    const picks: number[] = []

    for (const day of days) {
        for (const { span, start, end, late } of day.segments) {
            if (late || seen.has(span)) continue
            const skipped = Math.ceil((start - span.start) / step)
            const at = span.start + skipped * step
            if (at >= end || at + step > span.end) continue
            seen.add(span)
            picks.push(at)
            if (picks.length === count) return picks
        }
    }

    return picks
}
