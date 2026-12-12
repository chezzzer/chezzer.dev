import { secondsOf } from "~/lib/format"

export type Track = {
    at: number
    artist: string | null
    title: string
}

export const timestampPattern = /^(?:\d+:)?\d{1,2}:\d{2}$/

const trackLine = /^((?:\d+:)?\d{1,2}:\d{2})\s+(.+)$/
const separator = " - "

function trackOf(line: string): Track {
    const match = trackLine.exec(line)
    if (!match) {
        throw new Error(`tracklist line needs a start time: "${line}"`)
    }
    const at = secondsOf(match[1]!)
    const name = match[2]!.trim()
    const split = name.indexOf(separator)
    if (split === -1) return { at, artist: null, title: name }
    return {
        at,
        artist: name.slice(0, split).trim() || null,
        title: name.slice(split + separator.length).trim(),
    }
}

export function parseTracklist(text: string): Track[] {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map(trackOf)
        .sort((a, b) => a.at - b.at)
}

export function trackIndexAt(tracklist: Track[], seconds: number) {
    return tracklist.findLastIndex((track) => track.at <= seconds)
}

export function trackName(track: Track) {
    return track.artist
        ? `${track.artist}${separator}${track.title}`
        : track.title
}

function seededRandom(seed: string) {
    let state = [...seed].reduce(
        (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619),
        2166136261
    )
    return () => {
        state = (state + 0x6d2b79f5) | 0
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
    }
}

export function artistsIn(tracklist: Track[]) {
    const artists = new Map<string, string>()
    for (const track of tracklist) {
        for (const artist of track.artist?.split(", ") ?? []) {
            const name = artist.trim()
            const key = name.toLowerCase()
            if (/[a-z0-9]/i.test(name) && !artists.has(key)) {
                artists.set(key, name)
            }
        }
    }
    return [...artists.values()]
}

export function artistSample(artists: string[], seed: string, count = 5) {
    const random = seededRandom(seed)
    return artists
        .map((name) => ({ name, order: random() }))
        .sort((a, b) => a.order - b.order)
        .slice(0, count)
        .map(({ name }) => name)
}

export function youtubeUrlFor(id: string) {
    return `https://www.youtube.com/watch?v=${id}`
}

export function waveformSrcFor(slug: string) {
    return `/images/mixes/${slug}/waveform.svg`
}
