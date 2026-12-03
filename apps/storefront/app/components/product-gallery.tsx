import { cx } from "@multitenant/ui";
import { useState } from "react";

import type { ProductImage } from "~/catalogue/product";

export interface ProductGalleryProps {
  images: readonly ProductImage[];
  name: string;
}

export function ProductGallery({ images, name }: ProductGalleryProps) {
  const [selectedId, setSelectedId] = useState(images[0]?.id);
  const selected = images.find((image) => image.id === selectedId) ?? images[0];

  if (selected === undefined) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl border border-hairline bg-canvas-soft text-body-sm text-ink-mute">
        Brak zdjęcia
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-square overflow-hidden rounded-xl border border-hairline bg-canvas-soft">
        <img src={selected.url} alt={selected.alt ?? name} className="size-full object-cover" />
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-3">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setSelectedId(image.id)}
                aria-pressed={image.id === selected.id}
                aria-label={`Zdjęcie ${index + 1} z ${images.length}`}
                className={cx(
                  "block aspect-square w-full overflow-hidden rounded-md border bg-canvas-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  image.id === selected.id ? "border-accent ring-1 ring-accent" : "border-hairline",
                )}
              >
                <img src={image.url} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
