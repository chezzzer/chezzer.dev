import { sleepHour, wakeHour } from "~/lib/meet"
import { hourLabel } from "~/lib/meet-format"

export default function Legend({ hour12 }: { hour12: boolean }) {
    return (
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-text-muted">
            <li className="flex items-center gap-2">
                <span aria-hidden className="h-2.5 w-2.5 bg-moss/75" />
                free
            </li>
            <li className="flex items-center gap-2">
                <span aria-hidden className="h-2.5 w-2.5 bg-moss/25" />
                free, but before {hourLabel(wakeHour, hour12)} or after{" "}
                {hourLabel(sleepHour, hour12)} for you
            </li>
        </ul>
    )
}
