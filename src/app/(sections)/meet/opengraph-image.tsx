import { ogContentType, ogImage, ogSize } from "~/lib/og"

export const alt = "Meet"
export const size = ogSize
export const contentType = ogContentType

export default function Image() {
    return ogImage({ label: "/// meet", title: "find a time" })
}
