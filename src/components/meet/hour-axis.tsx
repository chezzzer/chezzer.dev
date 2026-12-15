import { hourLabel } from "~/lib/meet-format"
import { cn } from "~/lib/utils"

const hours = [0, 6, 12, 18, 24]

export default function HourAxis({ hour12 }: { hour12: boolean }) {
    return (
        <div
            aria-hidden
            className="relative mx-[calc(1rem+1px)] mt-8 h-5 sm:mx-[calc(1.25rem+1px)]"
        >
            {hours.map((hour) => (
                <span
                    key={hour}
                    className={cn(
                        "absolute top-0 text-xs whitespace-nowrap text-text-faint tabular-nums",
                        hour === 24 && "-translate-x-full",
                        hour > 0 && hour < 24 && "-translate-x-1/2"
                    )}
                    style={{ left: `${(hour / 24) * 100}%` }}
                >
                    {hourLabel(hour, hour12)}
                </span>
            ))}
        </div>
    )
}
