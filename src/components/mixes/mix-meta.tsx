import { type ReactNode } from "react"
import MetaRow from "~/components/layout/meta-row"
import { type ReleasedMix } from "~/lib/content"
import { formatDate } from "~/lib/format"
import { youtubeUrlFor } from "~/lib/mixes"

export default function MixMeta({
    mix,
    children,
}: {
    mix: ReleasedMix
    children: ReactNode
}) {
    return (
        <div className="lg:sticky lg:top-24">
            <div className="mb-6 text-sm leading-6 text-text-muted empty:hidden [&_a]:text-ember [&_p+p]:mt-3">
                {children}
            </div>
            <dl className="border-y border-line">
                <MetaRow label="recorded">{formatDate(mix.date)}</MetaRow>
                {mix.genres.length > 0 && (
                    <MetaRow label="genre">{mix.genres.join(", ")}</MetaRow>
                )}
                {mix.energy && <MetaRow label="energy">{mix.energy}</MetaRow>}
                <MetaRow label="length">{mix.duration}</MetaRow>
                <MetaRow label="tracks">{mix.tracklist.length}</MetaRow>
                {mix.youtube && (
                    <MetaRow label="links">
                        <a
                            href={youtubeUrlFor(mix.youtube)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ember underline decoration-ember/50 underline-offset-4 hover:decoration-ember"
                        >
                            YouTube
                        </a>
                    </MetaRow>
                )}
            </dl>
        </div>
    )
}
