import { spawn } from "node:child_process"

const sampleRate = 8000
const windowSize = sampleRate / 10
const bytesPerSample = 4
const points = 1200
const ceilingPercentile = 0.99
const contrast = 1.8
const floor = 0.03
const height = 100

function rms(sumOfSquares: number, count: number) {
    return count === 0 ? 0 : Math.sqrt(sumOfSquares / count)
}

export async function loudnessOf(file: string) {
    const ffmpeg = spawn(
        "ffmpeg",
        [
            "-v",
            "error",
            "-i",
            file,
            "-ac",
            "1",
            "-ar",
            String(sampleRate),
            "-f",
            "f32le",
            "-",
        ],
        { stdio: ["ignore", "pipe", "inherit"] }
    )
    const exited = new Promise<number | null>((resolve, reject) => {
        ffmpeg.on("error", reject)
        ffmpeg.on("close", resolve)
    })

    const windows: number[] = []
    let leftover: Buffer = Buffer.alloc(0)
    let sum = 0
    let count = 0
    let samples = 0

    for await (const chunk of ffmpeg.stdout as AsyncIterable<Buffer>) {
        const data = leftover.length ? Buffer.concat([leftover, chunk]) : chunk
        const usable = data.length - (data.length % bytesPerSample)
        for (let offset = 0; offset < usable; offset += bytesPerSample) {
            const sample = data.readFloatLE(offset)
            sum += sample * sample
            count += 1
            if (count === windowSize) {
                windows.push(rms(sum, count))
                sum = 0
                count = 0
            }
        }
        samples += usable / bytesPerSample
        leftover = data.subarray(usable)
    }
    if (count > 0) windows.push(rms(sum, count))

    const code = await exited
    if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)

    return { windows, seconds: samples / sampleRate }
}

function bucket(windows: number[]) {
    return Array.from({ length: points }, (_, index) => {
        const from = Math.floor((index * windows.length) / points)
        const to = Math.max(
            from + 1,
            Math.floor(((index + 1) * windows.length) / points)
        )
        const slice = windows.slice(from, to)
        const squares = slice.reduce((total, value) => total + value * value, 0)
        return rms(squares, slice.length)
    })
}

function shape(levels: number[]) {
    const sorted = [...levels].sort((a, b) => a - b)
    const ceiling =
        sorted[Math.floor((sorted.length - 1) * ceilingPercentile)] ?? 1
    return levels.map((level) => {
        const scaled = Math.min(1, level / (ceiling || 1)) ** contrast
        return Math.max(floor, scaled)
    })
}

export function waveformSvg(windows: number[]) {
    const steps = shape(bucket(windows))
        .map((level, index) => {
            const top = (height - level * height).toFixed(1)
            return `V${top}H${index + 1}`
        })
        .join("")
    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${points} ${height}" preserveAspectRatio="none">`,
        `<path fill="#fff" d="M0,${height}${steps}V${height}Z"/>`,
        "</svg>",
        "",
    ].join("\n")
}
