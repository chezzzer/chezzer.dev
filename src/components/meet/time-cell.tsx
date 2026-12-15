import { cn } from "~/lib/utils"

export default function TimeCell({
    label,
    time,
    detail,
    note,
    className,
}: {
    label: string
    time: string
    detail: string
    note?: string
    className?: string
}) {
    return (
        <div className={cn("min-w-0 bg-ink p-4 lg:p-6", className)}>
            <p className="text-xs text-text-muted">{label}</p>
            <p className="mt-2 font-mono text-2xl leading-none text-text tabular-nums lg:mt-3 lg:text-4xl">
                {time}
            </p>
            <p className="mt-2 truncate text-xs text-text-muted lg:mt-3 lg:text-sm">
                {detail}
            </p>
            {note && (
                <p className="mt-1 truncate text-xs text-text-faint lg:text-sm">
                    {note}
                </p>
            )}
        </div>
    )
}
