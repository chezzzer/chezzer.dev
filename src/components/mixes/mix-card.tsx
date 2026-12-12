import Image from "next/image"
import Link from "next/link"
import ArtistTicker from "~/components/mixes/artist-ticker"
import type { Mix } from "~/lib/content"
import { formatMonth } from "~/lib/format"
import { artistSample, artistsIn } from "~/lib/mixes"

export default function MixCard({ mix }: { mix: Mix }) {
    const artists = mix.comingSoon ? [] : artistsIn(mix.tracklist)
    const energy = mix.comingSoon ? undefined : mix.energy

    return (
        <Link
            href={`/mixes/${mix.slug}`}
            className="group flex gap-5 bg-ink p-5 transition-colors hover:bg-surface-1"
        >
            <div className="relative h-24 w-24 shrink-0 overflow-hidden border border-line bg-surface-1">
                {mix.cover ? (
                    <>
                        <Image
                            src={mix.cover.src}
                            alt={mix.cover.alt}
                            fill
                            sizes="96px"
                            className="scale-105 object-cover opacity-80 blur-[0.5px] grayscale-50 transition-opacity group-hover:opacity-100"
                        />
                        <div
                            aria-hidden
                            className="absolute inset-0 bg-ember opacity-40 mix-blend-color"
                        />
                    </>
                ) : (
                    <div
                        aria-hidden
                        className="absolute inset-0 dot-field opacity-70"
                    />
                )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
                <p className="label">
                    {formatMonth(mix.date)} /{" "}
                    {mix.comingSoon ? "coming soon" : mix.duration}
                    {mix.draft && (
                        <span className="ml-3 text-ember">draft</span>
                    )}
                </p>
                <p className="mt-2 font-mono text-lg text-text group-hover:text-ember">
                    {mix.title}
                </p>
                {artists.length > 0 && (
                    <ArtistTicker
                        sample={artistSample(artists, mix.slug)}
                        artists={artists}
                    />
                )}
                <p className="mt-auto pt-3 label text-text-faint">
                    {[mix.genres.join("  /  "), energy && `${energy} energy`]
                        .filter(Boolean)
                        .join("  •  ")}
                </p>
            </div>
        </Link>
    )
}
