"use client"

import { useEffect, useRef } from "react"
import YoutubeVideoElement from "youtube-video-element"
import { useMixPlayer } from "~/components/mixes/mix-player-context"

const config = { disablekb: 1, fs: 0, cc_load_policy: 0 } as const

export default function YoutubeFrame({
    id,
    title,
}: {
    id: string
    title: string
}) {
    const { attach } = useMixPlayer()
    const host = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const video = new YoutubeVideoElement()
        video.config = config
        video.playsInline = true
        video.className = "block h-full w-full"
        video.setAttribute("aria-label", title)
        video.src = `https://www.youtube-nocookie.com/embed/${id}`
        host.current?.append(video)
        attach(video)
        return () => {
            attach(null)
            video.removeAttribute("src")
            video.remove()
        }
    }, [attach, id, title])

    return <div ref={host} className="h-full w-full" />
}
