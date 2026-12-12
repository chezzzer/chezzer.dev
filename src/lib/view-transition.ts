const mobile = "(width < 48rem), (pointer: coarse)"

type TransitionOptions = Parameters<Document["startViewTransition"]>[0]

function isZoom(options: TransitionOptions) {
    return (
        typeof options === "object" &&
        [...(options.types ?? [])].includes("zoom")
    )
}

export function skipPageTransitionsOnMobile() {
    if (!("startViewTransition" in document)) return
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (options) => {
        if (matchMedia(mobile).matches && !isZoom(options)) {
            throw new Error("page transitions are off on mobile")
        }
        return start(options)
    }
}

function transitioning() {
    return (
        CSS.supports("selector(:active-view-transition)") &&
        document.documentElement.matches(":active-view-transition")
    )
}

export function afterViewTransition(run: () => void) {
    if (transitioning()) {
        requestAnimationFrame(() => afterViewTransition(run))
        return
    }
    run()
}
