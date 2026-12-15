"use client"

import { CheckIcon, CopyIcon } from "@phosphor-icons/react"
import { useState } from "react"

export default function CopyButton({
    label,
    text,
    title,
}: {
    label: string
    text: string
    title: string
}) {
    const [copied, setCopied] = useState(false)

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
        } catch {}
    }

    return (
        <button
            type="button"
            onClick={copy}
            title={title}
            aria-label={`copy ${title}`}
            className="flex items-center gap-1.5 rounded-full bg-surface-1 px-3 py-1.5 text-sm text-text lowercase embossed transition-colors hover:bg-surface-2"
        >
            {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            {label}
            <span className="sr-only" aria-live="polite">
                {copied ? "copied" : ""}
            </span>
        </button>
    )
}
