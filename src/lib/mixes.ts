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

export function youtubeUrlFor(id: string) {
    return `https://www.youtube.com/watch?v=${id}`
}

export function waveformSrcFor(slug: string) {
    return `/images/mixes/${slug}/waveform.svg`
}
