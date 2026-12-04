import { cx, ProductImage, type StorePreset } from "@multitenant/ui";
import { useState } from "react";

import type { ProductImage as Image } from "~/catalogue/product";

export interface ProductGalleryProps {
  images: readonly Image[];
  name: string;
  preset: StorePreset;
}

export function mosaicTileWide(index: number, count: number): boolean {
  return index === 0 || (index === count - 1 && (count - 1) % 2 === 1);
}

function Mosaic({ images, name }: { images: readonly Image[]; name: string }) {
  return (
    <section aria-label="Galeria zdjęć" className="grid min-w-0 grid-cols-2 gap-2">
      {images.map((image, index) => (
        <ProductImage
          key={image.id}
          src={image.url}
          alt={image.alt ?? (index === 0 ? name : `${name}, zdjęcie ${index + 1}`)}
          loading={index === 0 ? "eager" : "lazy"}
          className={cx(
            "rounded-none",
            mosaicTileWide(index, images.length) ? "col-span-2 aspect-video" : "aspect-square",
          )}
        />
      ))}
    </section>
  );
}

export function ProductGallery({ images, name, preset }: ProductGalleryProps) {
  const [selectedId, setSelectedId] = useState(images[0]?.id);
  const selectedIndex = Math.max(
    0,
    images.findIndex((image) => image.id === selectedId),
  );
  const selected = images[selectedIndex];
  const playful = preset === "zabawki";

  if (selected === undefined) {
    return (
      <section aria-label="Galeria zdjęć" className="min-w-0">
        <ProductImage
          tint={1}
          caption="Brak zdjęcia"
          className={cx(
            "aspect-square",
            playful && "aspect-4/3 rounded-lg border-2 border-ink",
            preset === "auto" && "aspect-video rounded-none",
          )}
        />
      </section>
    );
  }

  if (preset === "auto" && images.length > 1) {
    return <Mosaic images={images} name={name} />;
  }

  const thumbnails = images.length > 1 && (
    <ul
      className={cx(
        "m-0 flex list-none gap-2.5 p-0",
        playful ? "grid grid-cols-4 gap-3" : "md:flex-col max-md:order-last",
      )}
    >
      {images.map((image, index) => (
        <li key={image.id}>
          <button
            type="button"
            onClick={() => setSelectedId(image.id)}
            aria-current={image.id === selected.id ? "true" : undefined}
            aria-label={`Zdjęcie ${index + 1} z ${images.length}`}
            className={cx(
              "block cursor-pointer overflow-hidden",
              playful
                ? "aspect-square w-full rounded-sm border-2 border-ink aria-[current]:border-3"
                : "size-16 aria-[current]:outline-2 aria-[current]:outline-offset-2 aria-[current]:outline-ink md:size-19",
            )}
          >
            <ProductImage src={image.url} className="size-full rounded-none" />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label="Galeria zdjęć"
      className={cx("flex min-w-0 gap-4", playful ? "flex-col gap-3" : "max-md:flex-col")}
    >
      {!playful && thumbnails}
      <figure className="m-0 flex min-w-0 flex-1 flex-col gap-2.5">
        <ProductImage
          src={selected.url}
          alt={selected.alt ?? name}
          loading="eager"
          className={cx("aspect-square", playful && "aspect-4/3 rounded-lg border-2 border-ink")}
        />
        {images.length > 1 && !playful && (
          <figcaption className="mono text-xs text-ink-3">
            {selectedIndex + 1} / {images.length}
          </figcaption>
        )}
      </figure>
      {playful && thumbnails}
    </section>
  );
}
