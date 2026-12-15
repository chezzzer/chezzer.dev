import "server-only"

import { cacheLife, cacheTag } from "next/cache"
import { z } from "zod"
import { type Block } from "~/lib/meet"
import { db } from "~/server/db"

export const blocksTag = "blocked-times"

export const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const stamp = z.string().refine((value) => {
    const [date, time, ...rest] = value.split("T")
    return (
        rest.length === 0 &&
        z.iso.date().safeParse(date).success &&
        clock.safeParse(time).success
    )
})

export const blockSchema = z.union([
    z.strictObject({ date: z.iso.date() }),
    z
        .strictObject({ from: stamp, to: stamp })
        .refine((block) => block.from < block.to),
])

function dayAfter(date: string) {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
    const next = new Date(Date.UTC(year, month - 1, day + 1))
    return next.toISOString().slice(0, 10)
}

function row(block: Block) {
    return "date" in block
        ? {
              startsAt: `${block.date}T00:00`,
              endsAt: `${dayAfter(block.date)}T00:00`,
          }
        : { startsAt: block.from, endsAt: block.to }
}

export async function listBlocks(): Promise<Block[]> {
    const rows = await db.blockedTime.findMany({
        orderBy: [{ startsAt: "asc" }, { endsAt: "asc" }],
    })
    return rows.map(({ startsAt, endsAt }) => ({ from: startsAt, to: endsAt }))
}

export async function cachedBlocks() {
    "use cache"
    cacheTag(blocksTag)
    cacheLife("max")
    return listBlocks()
}

export async function addBlocks(blocks: Block[]) {
    await db.blockedTime.createMany({
        data: blocks.map(row),
        skipDuplicates: true,
    })
}

export async function removeBlocks(blocks: Block[]) {
    await db.blockedTime.deleteMany({ where: { OR: blocks.map(row) } })
}
