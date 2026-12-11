const dayFormat = new Intl.DateTimeFormat("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
})

const monthFormat = new Intl.DateTimeFormat("en-NZ", {
    month: "short",
    year: "numeric",
})

export function formatDate(iso: string) {
    return dayFormat.format(new Date(iso))
}

export function formatMonth(iso: string) {
    return monthFormat.format(new Date(iso))
}

export function yearOf(iso: string) {
    return iso.slice(0, 4)
}

export function secondsOf(timestamp: string) {
    return timestamp
        .split(":")
        .map(Number)
        .reduce((total, part) => total * 60 + part, 0)
}

export function formatTimestamp(seconds: number) {
    const total = Math.max(0, Math.floor(seconds))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const rest = String(total % 60).padStart(2, "0")
    if (hours === 0) return `${minutes}:${rest}`
    return `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
}
