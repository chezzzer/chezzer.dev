import { type CSSProperties } from "react"

const cell = 14
const rampRows = 48
const solidRows = 300
const openRadius = 10

const ramp = rampRows * cell
const solid = solidRows * cell
const band = ramp * 2 + solid
const sheet = `width='${cell}' height='${band}'`

function holes(top: number, openness: (row: number) => number) {
    return Array.from({ length: rampRows }, (_, row) => {
        const y = top + row * cell + cell / 2
        const radius = (openness(row) * openRadius).toFixed(2)
        return `<circle cx='${cell / 2}' cy='${y}' r='${radius}'/>`
    }).join("")
}

const closing = holes(0, (row) => (rampRows - row) / rampRows)
const opening = holes(ramp + solid, (row) => (row + 1) / rampRows)

const svg = `<svg xmlns='http://www.w3.org/2000/svg' ${sheet}><mask id='holes'><rect ${sheet} fill='white'/>${closing}${opening}</mask><rect ${sheet} mask='url(#holes)'/></svg>`

const encoded = svg.replace(/[<>#]/g, (character) =>
    encodeURIComponent(character)
)

export const halftoneStyle = {
    "--halftone": `url("data:image/svg+xml;utf8,${encoded}")`,
    "--halftone-cell": `${cell}px`,
    "--halftone-ramp": `${ramp}px`,
    "--halftone-band": `${band}px`,
} as CSSProperties
