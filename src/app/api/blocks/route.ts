import { createHash, timingSafeEqual } from "node:crypto"
import { revalidateTag } from "next/cache"
import { z } from "zod"
import {
    addBlocks,
    blockSchema,
    blocksTag,
    listBlocks,
    removeBlocks,
} from "~/lib/blocks"
import { env } from "~/lib/env"
import { type Block } from "~/lib/meet"

const body = z.strictObject({ blocks: z.array(blockSchema).min(1).max(100) })

function digest(value: string) {
    return createHash("sha256").update(value).digest()
}

function refusal(request: Request) {
    const expected = env.BLOCKS_TOKEN
    if (!expected) {
        return Response.json(
            { error: "BLOCKS_TOKEN is not set" },
            { status: 503 }
        )
    }

    const header = request.headers.get("authorization") ?? ""
    const [scheme, token = ""] = header.split(" ")
    if (
        scheme !== "Bearer" ||
        !timingSafeEqual(digest(token), digest(expected))
    ) {
        return Response.json({ error: "unauthorized" }, { status: 401 })
    }

    return null
}

async function change(
    request: Request,
    apply: (blocks: Block[]) => Promise<void>
) {
    const refused = refusal(request)
    if (refused) return refused

    const parsed = body.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
        return Response.json(
            { error: z.prettifyError(parsed.error) },
            { status: 400 }
        )
    }

    await apply(parsed.data.blocks)
    revalidateTag(blocksTag, { expire: 0 })
    return Response.json({ blocks: await listBlocks() })
}

export async function GET(request: Request) {
    return refusal(request) ?? Response.json({ blocks: await listBlocks() })
}

export function POST(request: Request) {
    return change(request, addBlocks)
}

export function DELETE(request: Request) {
    return change(request, removeBlocks)
}
