import { existsSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { formatTimestamp } from "~/lib/format"
import { waveformSrcFor } from "~/lib/mixes"
import {
    cutRecording,
    parseCut,
    preciseTime,
    removedSeconds,
    throughCuts,
} from "./mix/cut"
import { tracklistFor } from "./mix/tracklist"
import { loudnessOf, waveformSvg } from "./mix/waveform"

const usage =
    'usage: bun run mix "<Record YYYY-MM-DD at HHhMMmSSs.wav>" [youtube url or id] [--cut h:mm:ss.s-h:mm:ss.s ...]'
const recordingName = /(\d{4})-(\d{2})-(\d{2}) at (\d{2})h(\d{2})m(\d{2})s/
const youtubeId = /(?:v=|youtu\.be\/|embed\/|^)([\w-]{11})(?:[?&#]|$)/

function fail(message: string): never {
    console.error(message)
    process.exit(1)
}

function startOf(file: string) {
    const match = recordingName.exec(path.basename(file))
    if (!match) fail(`can't read a start time from the file name\n${usage}`)
    const [year, month, day, hour, minute, second] = match
        .slice(1)
        .map(Number) as [number, number, number, number, number, number]
    return {
        start: new Date(year, month - 1, day, hour, minute, second),
        day: `${match[1]}-${match[2]}-${match[3]}`,
    }
}

function mdxFor({
    day,
    youtube,
    duration,
    tracks,
}: {
    day: string
    youtube?: string | null
    duration: string
    tracks: string[]
}) {
    return [
        "---",
        `title: ${day.replaceAll("-", " ")}`,
        `date: ${day}`,
        youtube ? `youtube: ${youtube}` : "draft: true",
        `duration: "${duration}"`,
        "genres: []",
        "artists: []",
        "tracklist: |",
        ...tracks.map((track) => `    ${track}`),
        "---",
        "",
    ].join("\n")
}

const args = process.argv.slice(2)
const isCut = (index: number) =>
    args[index] === "--cut" || args[index - 1] === "--cut"
const cuts = args.flatMap((arg, index) =>
    args[index - 1] === "--cut" ? [parseCut(arg)] : []
)
const [file, video] = args.filter((_, index) => !isCut(index))
if (!file) fail(usage)

const youtube = video ? youtubeId.exec(video)?.[1] : null
if (video && !youtube) fail(`can't read a YouTube id from "${video}"`)

const { start, day } = startOf(file)
const recording = cuts.length ? await cutRecording(file, cuts) : null
if (recording) {
    console.log(`wrote ${recording.file}`)
    for (const cut of recording.cuts) {
        console.log(
            `cut ${preciseTime(cut.from)} to ${preciseTime(cut.to)} (match ${cut.score.toFixed(2)})`
        )
    }
}
const kept = recording?.cuts ?? []
const { windows, seconds } = await loudnessOf(recording?.file ?? file)
const duration = formatTimestamp(seconds)

const waveformFile = path.join("public", waveformSrcFor(day))
await mkdir(path.dirname(waveformFile), { recursive: true })
await writeFile(waveformFile, waveformSvg(windows))
console.log(`wrote ${waveformFile}`)

const plays = await tracklistFor(start, seconds + removedSeconds(kept))
const tracks = throughCuts(plays, kept).map(
    (track) => `${formatTimestamp(track.at)} ${track.name}`
)
const mdxFile = path.join("src", "content", "mixes", `${day}.mdx`)

if (existsSync(mdxFile)) {
    console.log(`${mdxFile} already exists, left as it is`)
    console.log(`duration: "${duration}"`)
    console.log(tracks.join("\n"))
} else {
    await writeFile(mdxFile, mdxFor({ day, youtube, duration, tracks }))
    console.log(
        `wrote ${mdxFile} (${tracks.length} tracks, ${duration}${youtube ? "" : ", draft"})`
    )
}
