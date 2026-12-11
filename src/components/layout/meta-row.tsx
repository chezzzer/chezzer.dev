import { type ReactNode } from "react"

export default function MetaRow({
    label,
    children,
}: {
    label: string
    children: ReactNode
}) {
    return (
        <div className="grid grid-cols-[6rem_1fr] gap-3 border-t border-line py-3 text-sm first:border-t-0">
            <dt className="label">{label}</dt>
            <dd className="text-text">{children}</dd>
        </div>
    )
}
