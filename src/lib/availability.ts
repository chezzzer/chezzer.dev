import "server-only"
import { z } from "zod"
import data from "~/content/availability.json"
import { cachedBlocks, clock } from "~/lib/blocks"
import { dayKeys, type Availability } from "~/lib/meet"
import { site } from "~/lib/site"

const schema = z.strictObject({
    weekly: z.record(z.enum(dayKeys), z.array(z.tuple([clock, clock]))),
})

const { weekly } = schema.parse(data)

export async function getAvailability(): Promise<Availability> {
    return { timeZone: site.timeZone, weekly, blocked: await cachedBlocks() }
}
