import { PanelGrid } from "~/components/layout/panel-grid"
import { type Availability } from "~/lib/meet"
import { weekGroups } from "~/lib/meet-format"

export default function UsualHours({
    weekly,
    className,
}: {
    weekly: Availability["weekly"]
    className?: string
}) {
    return (
        <PanelGrid columns={2} className={className}>
            {weekGroups(weekly).map((group) => (
                <div key={group.label} className="bg-ink p-5 sm:p-6">
                    <ul className="flex flex-col gap-2 font-mono text-3xl leading-none text-text tabular-nums sm:text-4xl">
                        {group.hours.map((hours) => (
                            <li key={hours}>{hours}</li>
                        ))}
                        {group.hours.length === 0 && (
                            <li className="text-text-faint">not free</li>
                        )}
                    </ul>
                    <p className="mt-3 text-sm text-text-muted">
                        {group.label}
                    </p>
                </div>
            ))}
        </PanelGrid>
    )
}
