import { type FileHandle, open } from "node:fs/promises"
import path from "node:path"
import { secondsOf } from "~/lib/format"

export type Cut = { from: number; to: number; score?: number }

type Wav = {
    channels: number
    rate: number
    frameBytes: number
    dataStart: number
    frames: number
}

const headerBytes = 4096
const chunkBytes = 1 << 23
const blendSeconds = 0.005
const matchSeconds = 0.5
const searchSeconds = 0.1
const goodMatch = 0.8

export function parseCut(value: string): Cut {
    const match = /^([\d:.]+)-([\d:.]+)$/.exec(value)
    const from = match ? secondsOf(match[1]!) : NaN
    const to = match ? secondsOf(match[2]!) : NaN
    if (!(to > from)) throw new Error(`can't read a cut from "${value}"`)
    return { from, to }
}

export function preciseTime(seconds: number) {
    const hours = Math.floor(seconds / 3600)
    const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")
    const rest = (seconds % 60).toFixed(3).padStart(6, "0")
    return `${hours}:${minutes}:${rest}`
}

export function removedSeconds(cuts: Cut[]) {
    return cuts.reduce((total, cut) => total + cut.to - cut.from, 0)
}

export function throughCuts<T extends { at: number }>(plays: T[], cuts: Cut[]) {
    return plays.flatMap((play, index) => {
        const inside = cuts.find(
            (cut) => play.at >= cut.from && play.at < cut.to
        )
        const next = plays[index + 1]
        if (inside && next && next.at < inside.to) return []
        const removed = removedSeconds(
            cuts.filter((cut) => cut.from <= play.at)
        )
        const join =
            inside && (inside.score ?? 0) < goodMatch
                ? inside.from -
                  removedSeconds(cuts.filter((cut) => cut.to <= inside.from))
                : 0
        return [{ ...play, at: Math.max(join, play.at - removed) }]
    })
}

async function wavOf(input: FileHandle): Promise<Wav> {
    const header = Buffer.alloc(headerBytes)
    await input.read(header, 0, headerBytes, 0)
    if (header.toString("ascii", 0, 4) !== "RIFF") {
        throw new Error("not a WAV file")
    }
    let at = 12
    let format: Omit<Wav, "dataStart" | "frames"> | null = null
    while (at + 8 <= headerBytes) {
        const id = header.toString("ascii", at, at + 4)
        const size = header.readUInt32LE(at + 4)
        if (id === "fmt ") {
            const channels = header.readUInt16LE(at + 10)
            const bits = header.readUInt16LE(at + 22)
            if (bits !== 16)
                throw new Error(`expected 16-bit audio, got ${bits}`)
            format = {
                channels,
                rate: header.readUInt32LE(at + 12),
                frameBytes: channels * 2,
            }
        }
        if (id === "data") {
            if (!format) throw new Error("WAV data comes before its format")
            const { size: fileBytes } = await input.stat()
            const dataBytes = Math.min(size, fileBytes - at - 8)
            return {
                ...format,
                dataStart: at + 8,
                frames: Math.floor(dataBytes / format.frameBytes),
            }
        }
        at += 8 + size + (size % 2)
    }
    throw new Error("no audio data found in the WAV header")
}

async function framesAt(
    input: FileHandle,
    wav: Wav,
    frame: number,
    count: number
) {
    const bytes = Buffer.alloc(count * wav.frameBytes)
    await input.read(
        bytes,
        0,
        bytes.length,
        wav.dataStart + frame * wav.frameBytes
    )
    return new Int16Array(bytes.buffer, bytes.byteOffset, count * wav.channels)
}

function mono(samples: Int16Array, channels: number) {
    const out = new Float64Array(samples.length / channels)
    for (let index = 0; index < samples.length; index++) {
        out[Math.floor(index / channels)]! += samples[index]!
    }
    return out
}

async function alignedEnd(
    input: FileHandle,
    wav: Wav,
    from: number,
    to: number
) {
    const length = Math.round(matchSeconds * wav.rate)
    const search = Math.round(searchSeconds * wav.rate)
    const before = mono(
        await framesAt(input, wav, from - length, length),
        wav.channels
    )
    const around = mono(
        await framesAt(input, wav, to - length - search, length + 2 * search),
        wav.channels
    )
    const beforeEnergy = before.reduce(
        (total, value) => total + value * value,
        0
    )
    let best = { lag: 0, score: -1 }
    for (let lag = 0; lag <= 2 * search; lag++) {
        let dot = 0
        let energy = 0
        for (let index = 0; index < length; index++) {
            const value = around[lag + index]!
            dot += before[index]! * value
            energy += value * value
        }
        const score = dot / Math.sqrt(beforeEnergy * energy || 1)
        if (score > best.score) best = { lag: lag - search, score }
    }
    return best.score >= goodMatch
        ? { frame: to + best.lag, score: best.score }
        : { frame: to, score: best.score }
}

async function copy(
    input: FileHandle,
    output: FileHandle,
    start: number,
    end: number
) {
    const buffer = Buffer.alloc(chunkBytes)
    for (let at = start; at < end; at += chunkBytes) {
        const { bytesRead } = await input.read(
            buffer,
            0,
            Math.min(chunkBytes, end - at),
            at
        )
        await output.write(buffer.subarray(0, bytesRead))
    }
}

async function blend(
    input: FileHandle,
    output: FileHandle,
    wav: Wav,
    from: number,
    to: number,
    frames: number
) {
    const outgoing = await framesAt(input, wav, from - frames, frames)
    const incoming = await framesAt(input, wav, to - frames, frames)
    const mixed = new Int16Array(outgoing.length)
    for (let index = 0; index < mixed.length; index++) {
        const weight = (Math.floor(index / wav.channels) + 0.5) / frames
        const value =
            outgoing[index]! * (1 - weight) + incoming[index]! * weight
        mixed[index] = Math.max(-32768, Math.min(32767, Math.round(value)))
    }
    await output.write(Buffer.from(mixed.buffer))
}

function headerFor(wav: Wav, frames: number) {
    const dataBytes = frames * wav.frameBytes
    const header = Buffer.alloc(44)
    header.write("RIFF", 0, "ascii")
    header.writeUInt32LE(36 + dataBytes, 4)
    header.write("WAVEfmt ", 8, "ascii")
    header.writeUInt32LE(16, 16)
    header.writeUInt16LE(1, 20)
    header.writeUInt16LE(wav.channels, 22)
    header.writeUInt32LE(wav.rate, 24)
    header.writeUInt32LE(wav.rate * wav.frameBytes, 28)
    header.writeUInt16LE(wav.frameBytes, 32)
    header.writeUInt16LE(16, 34)
    header.write("data", 36, "ascii")
    header.writeUInt32LE(dataBytes, 40)
    return header
}

export function cutFileFor(file: string) {
    const parsed = path.parse(file)
    return path.join(parsed.dir, `${parsed.name} cut${parsed.ext}`)
}

export async function cutRecording(file: string, cuts: Cut[]) {
    const input = await open(file, "r")
    try {
        const wav = await wavOf(input)
        const blendFrames = Math.round(blendSeconds * wav.rate)
        const ordered = [...cuts].sort((a, b) => a.from - b.from)
        const aligned: (Cut & { score: number })[] = []
        let kept = 0
        let last = 0
        for (const cut of ordered) {
            const from = Math.round(cut.from * wav.rate)
            const end = await alignedEnd(
                input,
                wav,
                from,
                Math.round(cut.to * wav.rate)
            )
            if (from - blendFrames < last || end.frame > wav.frames) {
                throw new Error(
                    `cut ${preciseTime(cut.from)} overlaps another or runs past the end`
                )
            }
            aligned.push({
                from: from / wav.rate,
                to: end.frame / wav.rate,
                score: end.score,
            })
            kept += from - last
            last = end.frame
        }
        kept += wav.frames - last

        const target = cutFileFor(file)
        const output = await open(target, "w")
        try {
            await output.write(headerFor(wav, kept))
            let at = 0
            for (const cut of aligned) {
                const from = Math.round(cut.from * wav.rate)
                const to = Math.round(cut.to * wav.rate)
                await copy(
                    input,
                    output,
                    wav.dataStart + at * wav.frameBytes,
                    wav.dataStart + (from - blendFrames) * wav.frameBytes
                )
                await blend(input, output, wav, from, to, blendFrames)
                at = to
            }
            await copy(
                input,
                output,
                wav.dataStart + at * wav.frameBytes,
                wav.dataStart + wav.frames * wav.frameBytes
            )
        } finally {
            await output.close()
        }
        return { file: target, cuts: aligned }
    } finally {
        await input.close()
    }
}
