"use client"

import { CaretDownIcon } from "@phosphor-icons/react"

const zones = Intl.supportedValuesOf("timeZone")
const regions = new Map<string, string[]>()

for (const zone of zones) {
    const region = zone.split("/")[0] ?? zone
    regions.set(region, [...(regions.get(region) ?? []), zone])
}

function placeName(zone: string) {
    const place = zone.split("/").slice(1).join(" / ")
    return (place || zone).replaceAll("_", " ")
}

export default function ZoneSelect({
    value,
    onChange,
}: {
    value: string
    onChange: (zone: string) => void
}) {
    return (
        <label className="flex min-w-0 flex-col gap-2">
            <span className="text-xs text-text-muted">your time zone</span>
            <span className="relative">
                <select
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="w-full appearance-none rounded-full bg-surface-1 py-2 pr-10 pl-5 text-sm text-text lowercase embossed transition-colors hover:bg-surface-2 sm:w-72"
                >
                    {!zones.includes(value) && (
                        <option value={value}>{value}</option>
                    )}
                    {[...regions].map(([region, places]) => (
                        <optgroup key={region} label={region}>
                            {places.map((zone) => (
                                <option key={zone} value={zone}>
                                    {placeName(zone)}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                <CaretDownIcon
                    size={14}
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-text-muted"
                />
            </span>
        </label>
    )
}
