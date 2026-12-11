"use client"

import { useEffect, useRef } from "react"
import { useMixPlayer } from "~/components/mixes/mix-player-context"
import { formatTimestamp } from "~/lib/format"

export default function ElapsedTime() {
    const { onTime } = useMixPlayer()
    const label = useRef<HTMLSpanElement>(null)

    useEffect(
        () =>
            onTime((seconds) => {
                if (label.current) {
                    label.current.textContent = formatTimestamp(seconds)
                }
            }),
        [onTime]
    )

    return (
        <span ref={label} className="label tabular-nums">
            0:00
        </span>
    )
}
