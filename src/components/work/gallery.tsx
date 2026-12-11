import Image from "next/image"
import ZoomImage from "~/components/mdx/zoom-image"
import { PanelGrid } from "~/components/layout/panel-grid"
import type { WorkImage } from "~/lib/content"

const sizes = "(min-width: 1024px) 540px, 100vw"
const className = "h-auto w-full border border-line"

export default function Gallery({ images }: { images: WorkImage[] }) {
    if (images.length === 0) return null

    return (
        <PanelGrid columns={2}>
            {images.map((image) => (
                <figure key={image.src} className="bg-ink p-4">
                    {image.width && image.height ? (
                        <ZoomImage
                            src={image.src}
                            alt={image.alt}
                            width={image.width}
                            height={image.height}
                            sizes={sizes}
                            className={className}
                        />
                    ) : (
                        <Image
                            src={image.src}
                            alt={image.alt}
                            width={image.width}
                            height={image.height}
                            sizes={sizes}
                            className={className}
                        />
                    )}
                    {image.caption && (
                        <figcaption className="mt-3 label">
                            {image.caption}
                        </figcaption>
                    )}
                </figure>
            ))}
        </PanelGrid>
    )
}
