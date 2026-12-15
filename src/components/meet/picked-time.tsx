"use client"

import { MinusIcon, PlusIcon, XIcon } from "@phosphor-icons/react"
import { Panel, PanelGrid } from "~/components/layout/panel-grid"
import CopyButton from "~/components/meet/copy-button"
import TimeCell from "~/components/meet/time-cell"
import { isLate, step, type Span } from "~/lib/meet"
import {
    dayIn,
    discordStamp,
    home,
    meetLink,
    messageText,
    timeIn,
    zoneName,
} from "~/lib/meet-format"
import { site } from "~/lib/site"

const stepButton =
    "flex items-center gap-1.5 rounded-full bg-surface-1 px-3 py-1.5 text-sm text-text lowercase embossed transition-colors enabled:hover:bg-surface-2 disabled:text-text-faint"

export default function PickedTime({
    pick,
    zone,
    homeZone,
    hour12,
    onPick,
}: {
    pick: { at: number; span: Span } | null
    zone: string
    homeZone: string
    hour12: boolean
    onPick: (at: number | null) => void
}) {
    if (!pick) {
        return (
            <aside className="max-lg:hidden lg:sticky lg:top-24">
                <PanelGrid columns={1}>
                    <Panel>
                        <p className="text-sm font-medium text-text">
                            no time picked
                        </p>
                        <p className="mt-3 text-sm leading-6 text-text-muted normal-case">
                            pick a green block, or one of the soonest times.
                        </p>
                    </Panel>
                </PanelGrid>
            </aside>
        )
    }

    const { at, span } = pick
    const earlier = at - step >= span.start ? at - step : null
    const later = at + 2 * step <= span.end ? at + step : null
    const same = zone === homeZone
    const text = messageText(zone, homeZone, at, hour12)

    return (
        <aside
            aria-label="picked time"
            className="z-30 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(3.5rem+env(safe-area-inset-bottom))] md:max-lg:bottom-0 lg:sticky lg:top-24"
        >
            <p className="sr-only" aria-live="polite">
                {text}
            </p>
            <PanelGrid
                columns={1}
                className="relative grid-cols-2 max-lg:border-x-0 max-lg:border-b-0 lg:grid-cols-1"
            >
                <TimeCell
                    label={same ? "your time and mine" : "your time"}
                    time={timeIn(zone, at, hour12)}
                    detail={`${dayIn(zone, at)} · ${zoneName(zone)}`}
                    note={isLate(zone, at) ? "late for you" : undefined}
                    className={same ? "col-span-full" : undefined}
                />
                {!same && (
                    <TimeCell
                        label={`${site.name}'s time`}
                        time={timeIn(homeZone, at, hour12)}
                        detail={`${dayIn(homeZone, at)} · ${home.name}`}
                    />
                )}
                <div className="col-span-full flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-ink p-4 lg:p-6">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={earlier === null}
                            aria-label="30 minutes earlier"
                            onClick={() => onPick(earlier)}
                            className={stepButton}
                        >
                            <MinusIcon size={12} />
                            30 min
                        </button>
                        <button
                            type="button"
                            disabled={later === null}
                            aria-label="30 minutes later"
                            onClick={() => onPick(later)}
                            className={stepButton}
                        >
                            <PlusIcon size={12} />
                            30 min
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="mr-1 text-xs text-text-muted">
                            copy
                        </span>
                        <CopyButton
                            label="discord"
                            text={discordStamp(at)}
                            title="a discord timestamp, shown in everyone's own time"
                        />
                        <CopyButton
                            label="text"
                            text={text}
                            title="the time as plain text"
                        />
                        <CopyButton
                            label="link"
                            text={meetLink(at)}
                            title="a link to this page with the time picked"
                        />
                    </div>
                </div>
                <button
                    type="button"
                    aria-label="clear the picked time"
                    onClick={() => onPick(null)}
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:text-text"
                >
                    <XIcon size={14} />
                </button>
            </PanelGrid>
        </aside>
    )
}
