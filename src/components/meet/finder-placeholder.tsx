import { PanelGrid } from "~/components/layout/panel-grid"
import { daysShown } from "~/lib/meet"

const rows = Array.from({ length: daysShown }, (_, index) => index)

export default function FinderPlaceholder() {
    return (
        <div
            aria-hidden
            className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start"
        >
            <div className="min-w-0">
                <div className="h-[3.75rem]" />
                <div className="mt-6 h-9" />
                <div className="mt-8 h-5" />
                <PanelGrid columns={1} className="mt-2">
                    {rows.map((row) => (
                        <div key={row} className="bg-ink px-4 py-3 sm:px-5">
                            <div className="h-5" />
                            <div className="mt-2 h-8 bg-surface-1 debossed" />
                        </div>
                    ))}
                </PanelGrid>
            </div>
        </div>
    )
}
