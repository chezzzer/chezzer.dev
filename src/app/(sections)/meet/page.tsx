import DotBand from "~/components/layout/dot-band"
import PageTransition from "~/components/layout/page-transition"
import Section from "~/components/layout/section"
import SectionHeader from "~/components/layout/section-header"
import StackedHeading from "~/components/layout/stacked-heading"
import Finder from "~/components/meet/finder"
import UsualHours from "~/components/meet/usual-hours"
import StatusStrip from "~/components/status/status-strip"
import { getAvailability } from "~/lib/availability"
import { daysShown } from "~/lib/meet"
import { pageMetadata } from "~/lib/seo"

export const metadata = pageMetadata({
    title: "Meet",
    description:
        "when chezzer is usually free to talk, shown in your time zone.",
    path: "/meet",
})

export default async function MeetPage() {
    const availability = await getAvailability()

    return (
        <PageTransition>
            <Section className="mt-6">
                <SectionHeader label="meet" meta={`next ${daysShown} days`} />
                <StackedHeading
                    as="h1"
                    className="mt-8"
                    lines={["find a time", "we're both awake"]}
                />
                <p className="mt-6 max-w-[58ch] text-lg leading-8 text-text-muted">
                    i live in new zealand, so my day is usually your night.
                    these are the times I&apos;m normally free, shown in your
                    time. pick one and send it to me. nothing gets booked here,
                    it just saves the back and forth.
                </p>
                <div className="mt-8">
                    <StatusStrip />
                </div>
                <Finder availability={availability} />
            </Section>
            <DotBand />
            <Section>
                <SectionHeader label="usual hours" meta="new zealand time" />
                <UsualHours weekly={availability.weekly} className="mt-10" />
                <p className="mt-6 max-w-[58ch] text-text-muted">
                    that&apos;s a normal week. when I&apos;ve got something on,
                    those times come out of the list above.
                </p>
            </Section>
        </PageTransition>
    )
}
