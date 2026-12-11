const endMargin = 10

function keyFor(slug: string) {
    return `mix-progress:${slug}`
}

export function savedProgress(slug: string) {
    return Number(localStorage.getItem(keyFor(slug))) || null
}

export function storeProgress(slug: string, seconds: number, duration: number) {
    if (seconds >= 1 && seconds < duration - endMargin) {
        localStorage.setItem(keyFor(slug), String(Math.floor(seconds)))
    } else {
        localStorage.removeItem(keyFor(slug))
    }
}
