import {
  buttonClassName,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  cx,
  Dialog,
} from "@multitenant/ui";
import { type KeyboardEvent, type MouseEvent, useId, useRef, useState } from "react";

import { anchorId } from "../data";
import { blockMedia, imageAlt, largestVariant } from "../media";
import type { BlockData, BlockMedia, GalleryProps } from "../types";
import { BlockImage } from "./block-image";
import { present, Section } from "./shared";

export interface GalleryImage {
  key: string;
  media: BlockMedia;
  alt: string;
  caption: string;
}

export function galleryImages(items: GalleryProps["items"] | undefined, data: BlockData): GalleryImage[] {
  return (items ?? []).flatMap((item, index) => {
    const media = blockMedia(data, item.imageId);

    return media === null
      ? []
      : [
          {
            key: `${media.id}-${index}`,
            media,
            alt: imageAlt(item.alt, media),
            caption: item.caption?.trim() ?? "",
          },
        ];
  });
}

export function wrapIndex(index: number, length: number): number {
  return length === 0 ? 0 : (index + length) % length;
}

function fullSizeUrl(media: BlockMedia): string {
  return largestVariant(media)?.url ?? media.url;
}

function Lightbox({
  images,
  index,
  titleId,
  onIndex,
  onClose,
}: {
  images: GalleryImage[];
  index: number | null;
  titleId: string;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const current = index === null ? undefined : images[index];
  const many = images.length > 1;

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (index === null || !many) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      onIndex(wrapIndex(index + 1, images.length));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      onIndex(wrapIndex(index - 1, images.length));
    }
  }

  return (
    <Dialog
      open={current !== undefined}
      onClose={onClose}
      initialFocus={closeRef}
      aria-labelledby={titleId}
      onKeyDown={handleKeyDown}
      className="w-[min(72rem,calc(100vw-2rem))]"
    >
      {current !== undefined && index !== null && (
        <figure className="m-0 flex flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <p id={titleId} className="mono text-xs text-ink-2" aria-live="polite">
              Zdjęcie {index + 1} z {images.length}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Zamknij podgląd"
              className={buttonClassName({ variant: "ghost", size: "md", icon: true })}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="relative flex items-center justify-center bg-sunk">
            <img
              src={fullSizeUrl(current.media)}
              alt={current.alt}
              width={current.media.width ?? undefined}
              height={current.media.height ?? undefined}
              className="max-h-[calc(100dvh-12rem)] w-auto max-w-full object-contain"
            />
            {many && (
              <>
                <button
                  type="button"
                  onClick={() => onIndex(wrapIndex(index - 1, images.length))}
                  aria-label="Poprzednie zdjęcie"
                  className={cx(
                    buttonClassName({ variant: "secondary", size: "md", icon: true }),
                    "absolute top-1/2 left-3 -translate-y-1/2",
                  )}
                >
                  <ChevronLeftIcon />
                </button>
                <button
                  type="button"
                  onClick={() => onIndex(wrapIndex(index + 1, images.length))}
                  aria-label="Następne zdjęcie"
                  className={cx(
                    buttonClassName({ variant: "secondary", size: "md", icon: true }),
                    "absolute top-1/2 right-3 -translate-y-1/2",
                  )}
                >
                  <ChevronRightIcon />
                </button>
              </>
            )}
          </div>
          {present(current.caption) && (
            <figcaption className="px-4 py-3 text-sm text-ink-2">{current.caption}</figcaption>
          )}
        </figure>
      )}
    </Dialog>
  );
}

function Thumbnail({
  image,
  index,
  total,
  sizes,
  onOpen,
}: {
  image: GalleryImage;
  index: number;
  total: number;
  sizes: string;
  onOpen: (index: number) => void;
}) {
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    onOpen(index);
  }

  return (
    <figure className="m-0 flex flex-col gap-2">
      <a
        href={fullSizeUrl(image.media)}
        onClick={open}
        aria-label={`Powiększ zdjęcie ${index + 1} z ${total}${image.alt === "" ? "" : `: ${image.alt}`}`}
        className="group block aspect-4/3 overflow-hidden rounded-xs bg-sunk preset-zabawki:rounded-md preset-zabawki:border-2 preset-zabawki:border-ink"
      >
        <BlockImage
          media={image.media}
          alt={image.alt}
          sizes={sizes}
          className="transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </a>
      {present(image.caption) && (
        <figcaption className="text-sm text-ink-2">{image.caption}</figcaption>
      )}
    </figure>
  );
}

function Carousel({
  images,
  label,
  onOpen,
}: {
  images: GalleryImage[];
  label: string;
  onOpen: (index: number) => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  function scroll(direction: 1 | -1) {
    const list = listRef.current;

    if (list !== null) {
      list.scrollBy({ left: direction * list.clientWidth * 0.8, behavior: "smooth" });
    }
  }

  return (
    <div role="region" aria-roledescription="karuzela" aria-label={label} className="flex flex-col gap-4">
      <ul
        ref={listRef}
        className="m-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth p-0 pb-2 motion-reduce:scroll-auto"
      >
        {images.map((image, index) => (
          <li
            key={image.key}
            aria-roledescription="slajd"
            aria-label={`${index + 1} z ${images.length}`}
            className="shrink-0 basis-[82%] snap-start sm:basis-[46%] lg:basis-[31%]"
          >
            <Thumbnail
              image={image}
              index={index}
              total={images.length}
              sizes="(min-width: 1040px) 31vw, (min-width: 640px) 46vw, 82vw"
              onOpen={onOpen}
            />
          </li>
        ))}
      </ul>
      {images.length > 1 && (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Przewiń w lewo"
            className={buttonClassName({ variant: "secondary", size: "md", icon: true })}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Przewiń w prawo"
            className={buttonClassName({ variant: "secondary", size: "md", icon: true })}
          >
            <ChevronRightIcon />
          </button>
        </div>
      )}
    </div>
  );
}

export function Gallery({ data, ...props }: GalleryProps & { data: BlockData }) {
  const titleId = useId();
  const lightboxTitleId = useId();
  const [opened, setOpened] = useState<number | null>(null);
  const images = galleryImages(props.items, data);
  const label = present(props.title) ? props.title : "Galeria";

  if (images.length === 0) {
    return null;
  }

  return (
    <Section
      id={present(props.title) ? anchorId(props.title) : undefined}
      labelledBy={present(props.title) ? titleId : undefined}
      className="shell"
    >
      {present(props.title) && (
        <h2 id={titleId} className="heading mb-5 text-h3 md:mb-7 md:text-h2">
          {props.title}
        </h2>
      )}
      {props.layout === "carousel" ? (
        <Carousel images={images} label={label} onOpen={setOpened} />
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.key}>
              <Thumbnail
                image={image}
                index={index}
                total={images.length}
                sizes="(min-width: 1040px) 31vw, (min-width: 640px) 46vw, 100vw"
                onOpen={setOpened}
              />
            </li>
          ))}
        </ul>
      )}
      <Lightbox
        images={images}
        index={opened}
        titleId={lightboxTitleId}
        onIndex={setOpened}
        onClose={() => setOpened(null)}
      />
    </Section>
  );
}
