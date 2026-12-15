import { type Availability, type DayKey, type Hours } from "~/lib/meet"
import { site } from "~/lib/site"

const locale = "en-NZ"
const formatters = new Map<string, Intl.DateTimeFormat>()

export const home = { name: "New Zealand", short: "NZ" }

function formatter(key: string, options: Intl.DateTimeFormatOptions) {
    const cached = formatters.get(key)
    if (cached) return cached
    const created = new Intl.DateTimeFormat(locale, options)
    formatters.set(key, created)
    return created
}

function clockParts(zone: string, at: number, hour12: boolean) {
    const parts = formatter(`clock:${zone}:${hour12}`, {
        timeZone: zone,
        hour: hour12 ? "numeric" : "2-digit",
        minute: "2-digit",
        hourCycle: hour12 ? "h12" : "h23",
    }).formatToParts(at)
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? ""
    return {
        hour: part("hour"),
        minute: part("minute"),
        period: part("dayPeriod").toLowerCase(),
    }
}

export function timeIn(zone: string, at: number, hour12: boolean) {
    const { hour, minute, period } = clockParts(zone, at, hour12)
    return hour12 ? `${hour}:${minute} ${period}` : `${hour}:${minute}`
}

export function dayIn(zone: string, at: number) {
    const parts = formatter(`day:${zone}`, {
        timeZone: zone,
        weekday: "short",
        day: "numeric",
        month: "short",
    }).formatToParts(at)
    return (["weekday", "day", "month"] as const)
        .map((type) => parts.find((item) => item.type === type)?.value)
        .join(" ")
}

export function rangeIn(
    zone: string,
    start: number,
    end: number,
    hour12: boolean
) {
    const from = clockParts(zone, start, hour12)
    const to = clockParts(zone, end, hour12)
    if (!hour12) return `${from.hour}:${from.minute}–${to.hour}:${to.minute}`
    const short = (time: typeof from) =>
        time.minute === "00" ? time.hour : `${time.hour}:${time.minute}`
    return from.period === to.period
        ? `${short(from)}–${short(to)} ${to.period}`
        : `${short(from)} ${from.period}–${short(to)} ${to.period}`
}

export function hourLabel(hour: number, hour12: boolean) {
    if (!hour12) return `${String(hour).padStart(2, "0")}:00`
    return `${hour % 12 || 12} ${hour % 24 < 12 ? "am" : "pm"}`
}

export function zoneName(zone: string) {
    return (zone.split("/").at(-1) ?? zone).replaceAll("_", " ")
}

export function discordStamp(at: number) {
    return `<t:${Math.round(at / 1000)}:F>`
}

export function meetLink(at: number) {
    return `${site.url}/meet?t=${Math.round(at / 1000)}`
}

export function messageText(
    zone: string,
    homeZone: string,
    at: number,
    hour12: boolean
) {
    const theirs = `${dayIn(zone, at)}, ${timeIn(zone, at, hour12)}`
    if (zone === homeZone) return `${theirs} ${home.short} time`
    const his = `${dayIn(homeZone, at)}, ${timeIn(homeZone, at, hour12)}`
    return `${theirs} ${zoneName(zone)} time (${his} for ${site.name} in ${home.short})`
}

const week: { key: DayKey; name: string }[] = [
    { key: "mon", name: "monday" },
    { key: "tue", name: "tuesday" },
    { key: "wed", name: "wednesday" },
    { key: "thu", name: "thursday" },
    { key: "fri", name: "friday" },
    { key: "sat", name: "saturday" },
    { key: "sun", name: "sunday" },
]

function hoursLabel([opens, closes]: Hours) {
    const at = (value: string) => {
        const [hours = 0, minutes = 0] = value.split(":").map(Number)
        return Date.UTC(2000, 0, 1, hours, minutes)
    }
    return rangeIn("UTC", at(opens), at(closes), true)
}

export function weekGroups(weekly: Availability["weekly"]) {
    const groups: { names: string[]; hours: string[] }[] = []

    for (const { key, name } of week) {
        const hours = weekly[key].map(hoursLabel)
        const last = groups.at(-1)
        if (last?.hours.join() === hours.join()) last.names.push(name)
        else groups.push({ names: [name], hours })
    }

    return groups.map(({ names, hours }) => ({
        label:
            names.length > 2
                ? `${names[0]} to ${names.at(-1)}`
                : names.join(" and "),
        hours,
    }))
}
