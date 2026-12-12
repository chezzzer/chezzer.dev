const secondsPerCharacter = 0.139

export default function ArtistTicker({
    sample,
    artists,
}: {
    sample: string[]
    artists: string[]
}) {
    const loop = `${artists.join(", ")},`
    const speed = { animationDuration: `${loop.length * secondsPerCharacter}s` }

    return (
        <div className="relative mt-1 overflow-hidden text-sm leading-5 text-text-muted">
            <p className="truncate group-hover:opacity-0">
                {sample.join(", ")}
            </p>
            <div
                aria-hidden
                className="absolute inset-0 opacity-0 group-hover:opacity-100"
            >
                <div
                    style={speed}
                    className="flex w-max animate-marquee whitespace-nowrap motion-reduce:animate-none"
                >
                    <span className="pr-[1ch]">{loop}</span>
                    <span className="pr-[1ch]">{loop}</span>
                </div>
            </div>
        </div>
    )
}
