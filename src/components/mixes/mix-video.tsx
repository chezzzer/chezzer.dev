"use client"

import dynamic from "next/dynamic"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { cn } from "~/lib/utils"

const YoutubeFrame = dynamic(() => import("~/components/mixes/youtube-frame"), {
    ssr: false,
})

export default function MixVideo({
    id,
    title,
}: {
    id?: string
    title: string
}) {
    const { blocked } = useMixPlayer()

    return (
        <div
            className={cn(
                "aspect-video min-h-[200px] w-full bg-surface-1 lg:aspect-auto lg:h-full lg:min-h-[202px]",
                blocked && "outline-2 outline-ember"
            )}
        >
            {id ? (
                <YoutubeFrame id={id} title={title} />
            ) : (
                <p className="grid h-full place-items-center label text-text-faint">
                    not on youtube yet
                </p>
            )}
        </div>
    )
}
