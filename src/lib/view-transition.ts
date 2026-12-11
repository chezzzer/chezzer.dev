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
