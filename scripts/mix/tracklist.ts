import { readFile } from "node:fs/promises"
import path from "node:path"

type Play = {
    at: number
    name: string
}

const defaultHistoryDelay = 45
const startSlack = 5
const leadInGap = 30
const plainRemix = "original mix"

const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&apos;": "'",
}

function virtualDjRoot() {
    const local = process.env.LOCALAPPDATA
    if (!local) throw new Error("LOCALAPPDATA is not set")
    return path.join(local, "VirtualDJ")
}

function field(entry: string, name: string) {
    const match = new RegExp(`<${name}>(.*?)</${name}>`).exec(entry)
    if (!match) return null
    return match[1]!
        .replace(/&(amp|lt|gt|quot|apos);/g, (entity) => entities[entity]!)
        .trim()
}

function nameOf(entry: string) {
    const title = field(entry, "title")
    if (!title) return null
    const artist = field(entry, "artist")
    const remix = field(entry, "remix")
    const shown =
        remix &&
        remix.toLowerCase() !== plainRemix &&
        !title.toLowerCase().includes(`(${remix.toLowerCase()})`)
    const version = shown ? ` (${remix})` : ""
    return `${artist ? `${artist} - ` : ""}${title}${version}`
}

async function historyDelay() {
    const settings = await readFile(
        path.join(virtualDjRoot(), "settings.xml"),
        "utf8"
    ).catch(() => "")
    const value = field(settings, "historyDelay")
    return value ? Number(value) : defaultHistoryDelay
}

function historyFileFor(start: Date) {
    const year = String(start.getFullYear())
    const month = String(start.getMonth() + 1).padStart(2, "0")
    const day = String(start.getDate()).padStart(2, "0")
    return path.join(
        virtualDjRoot(),
        "History",
        year,
        month,
        `${year}-${month}-${day}.m3u`
    )
}

export async function tracklistFor(start: Date, seconds: number) {
    const delay = await historyDelay()
    const startedAt = start.getTime() / 1000
    const history = await readFile(historyFileFor(start), "utf8")

    const plays = history
        .split(/\r?\n/)
        .filter((line) => line.startsWith("#EXTVDJ:"))
        .flatMap((entry): Play[] => {
            const name = nameOf(entry)
            const played = Number(field(entry, "lastplaytime"))
            if (!name || !Number.isFinite(played)) return []
            return [{ name, at: played - delay - startedAt }]
        })
        .sort((a, b) => a.at - b.at)

    const recorded = plays
        .filter((play) => play.at >= -startSlack && play.at < seconds)
        .map((play) => ({ ...play, at: Math.max(0, play.at) }))
    const before = plays.findLast((play) => play.at < -startSlack)
    const first = recorded[0]
    const leadIn = before && (!first || first.at > leadInGap)

    return leadIn ? [{ ...before, at: 0 }, ...recorded] : recorded
}
