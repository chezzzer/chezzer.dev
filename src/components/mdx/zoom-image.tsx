"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { flushSync } from "react-dom"

type Phase = "idle" | "ready" | "open"

const transitionName = "zoom-image"

function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function canMorph() {
    return (
        "startViewTransition" in document &&
        CSS.supports("selector(:active-view-transition-type(zoom))") &&
        !prefersReducedMotion()
    )
}

async function morph(update: () => void) {
    if (!canMorph()) {
        update()
        return
    }
    await document.startViewTransition({ update, types: ["zoom"] }).finished
}

export default function ZoomImage({
    src,
    alt,
    width,
    height,
    sizes = "(min-width: 1024px) 720px, 100vw",
    className = "h-auto w-full",
}: {
    src: string
    alt: string
    width: number
    height: number
    sizes?: string
    className?: string
}) {
    const dialog = useRef<HTMLDialogElement>(null)
    const thumb = useRef<HTMLImageElement>(null)
    const [phase, setPhase] = useState<Phase>("idle")
    const [placeholder, setPlaceholder] = useState<string>()

    const open = () => {
        flushSync(() => {
            setPlaceholder(thumb.current?.currentSrc)
            setPhase("ready")
        })
        void morph(() => {
            flushSync(() => setPhase("open"))
            dialog.current?.showModal()
        })
    }

    const close = async () => {
        await morph(() => {
            dialog.current?.close()
            flushSync(() => setPhase("ready"))
        })
        setPhase("idle")
    }

    return (
        <>
            <button
                type="button"
                onClick={open}
                aria-label={`Enlarge image: ${alt}`}
                className="block w-full cursor-zoom-in"
            >
                <Image
                    ref={thumb}
                    src={src}
                    alt={alt}
                    width={width}
                    height={height}
                    sizes={sizes}
                    className={className}
                    style={{
                        viewTransitionName:
                            phase === "ready" ? transitionName : undefined,
                    }}
                />
            </button>
            <dialog
                ref={dialog}
                onClick={() => void close()}
                onCancel={(event) => {
                    event.preventDefault()
                    void close()
                }}
                className="m-auto max-h-none max-w-none cursor-zoom-out bg-transparent p-0 outline-none backdrop:bg-ink/85"
            >
                <Image
                    src={src}
                    alt={alt}
                    width={width}
                    height={height}
                    sizes="100vw"
                    className="h-auto max-w-none bg-cover"
                    style={{
                        width: `min(94vw, ${width}px, calc(92vh * ${width} / ${height}))`,
                        aspectRatio: `${width} / ${height}`,
                        viewTransitionName:
                            phase === "open" ? transitionName : undefined,
                        backgroundImage: placeholder
                            ? `url("${placeholder}")`
                            : undefined,
                    }}
                />
            </dialog>
        </>
    )
}
