import type { Metadata } from "next"
import BackLink from "~/components/layout/back-link"
import JsonLd from "~/components/layout/json-ld"
import PageTransition from "~/components/layout/page-transition"
import SectionHeader from "~/components/layout/section-header"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import MixMeta from "~/components/mixes/mix-meta"
import MixPlayerProvider from "~/components/mixes/mix-player-provider"
import MixTransport from "~/components/mixes/mix-transport"
import MixVideo from "~/components/mixes/mix-video"
import NowPlaying from "~/components/mixes/now-playing"
import Tracklist from "~/components/mixes/tracklist"
import { getMix, listMixes, type Mix, type ReleasedMix } from "~/lib/content"
import { formatDate, secondsOf } from "~/lib/format"
import { waveformSrcFor } from "~/lib/mixes"
import { breadcrumbJsonLd, pageMetadata, mixJsonLd } from "~/lib/seo"

export async function generateStaticParams() {
    const mixes = await listMixes()
    return mixes.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({
    params,
}: PageProps<"/mixes/[slug]">): Promise<Metadata> {
    const { slug } = await params
    const item = await getMix(slug)
    if (!item) return { title: "Not found" }
    return pageMetadata({
        title: item.title,
        description: item.comingSoon
            ? "first mix is on the way."
            : `a ${item.duration} mix. ${item.genres.join(", ")}.`,
        path: `/mixes/${slug}`,
        type: "website",
    })
}

export default function MixDetailPage({ params }: PageProps<"/mixes/[slug]">) {
    return (
        <PageTransition>
            <article className="site-container mt-6">
                <BackLink href="/mixes" label="all mixes" />
                <Suspense fallback={<MixSkeleton />}>
                    <MixDetail params={params} />
                </Suspense>
            </article>
        </PageTransition>
    )
}

async function MixDetail({
    params,
}: Pick<PageProps<"/mixes/[slug]">, "params">) {
    const { slug } = await params
    const mix = await getMix(slug)
    if (!mix) notFound()

    const { default: Content } = await import(`~/content/mixes/${slug}.mdx`)

    return (
        <>
            <JsonLd
                data={[
                    ...(mix.comingSoon ? [] : [mixJsonLd(mix)]),
                    breadcrumbJsonLd([
                        { name: "mixes", path: "/mixes" },
                        { name: mix.title, path: `/mixes/${slug}` },
                    ]),
                ]}
            />
            {mix.comingSoon ? (
                <UpcomingMix mix={mix}>
                    <Content />
                </UpcomingMix>
            ) : (
                <ReleasedMixPlayer mix={mix}>
                    <Content />
                </ReleasedMixPlayer>
            )}
        </>
    )
}

function ReleasedMixPlayer({
    mix,
    children,
}: {
    mix: ReleasedMix
    children: React.ReactNode
}) {
    return (
        <MixPlayerProvider
            slug={mix.slug}
            tracklist={mix.tracklist}
            duration={secondsOf(mix.duration)}
        >
            <div className="mb-12 grid grid-cols-[minmax(0,1fr)] gap-px border border-line bg-line lg:grid-cols-[1fr_22.5rem]">
                <header className="flex min-w-0 flex-col gap-3 bg-ink px-6 py-5">
                    <div className="flex flex-col gap-1.5">
                        <h1 className="text-3xl leading-tight">{mix.title}</h1>
                        <NowPlaying />
                    </div>
                    <div className="mt-auto">
                        <MixTransport waveform={waveformSrcFor(mix.slug)} />
                    </div>
                </header>
                <MixVideo id={mix.youtube} title={mix.title} />
                <section className="bg-ink">
                    <div className="p-6 pb-4">
                        <SectionHeader
                            label="tracklist"
                            meta={`${mix.tracklist.length} tracks`}
                        />
                    </div>
                    <Tracklist />
                </section>
                <aside className="bg-ink p-6">
                    <div className="lg:sticky lg:top-42">
                        <MixMeta mix={mix}>{children}</MixMeta>
                    </div>
                </aside>
            </div>
        </MixPlayerProvider>
    )
}

function UpcomingMix({
    mix,
    children,
}: {
    mix: Mix
    children: React.ReactNode
}) {
    return (
        <>
            <header className="border-y border-line py-10 sm:py-14">
                <p className="flex flex-wrap items-center gap-x-3 label">
                    <time dateTime={mix.date}>{formatDate(mix.date)}</time>
                    <span className="text-text-faint">coming soon</span>
                </p>
                <h1 className="mt-4 max-w-[24ch] text-3xl leading-tight sm:text-5xl">
                    {mix.title}
                </h1>
                {mix.genres.length > 0 && (
                    <p className="mt-4 label text-text-faint">
                        {mix.genres.join("  /  ")}
                    </p>
                )}
            </header>
            <div className="py-10">
                <p className="label">not up yet</p>
            </div>
            <div className="prose-chezzer prose pb-12">{children}</div>
        </>
    )
}

function MixSkeleton() {
    return (
        <div aria-hidden className="border-y border-line py-14">
            <div className="h-3 w-40 bg-surface-2" />
            <div className="mt-6 h-10 w-1/2 bg-surface-2" />
        </div>
    )
}
