import type { BlockData, BlockMedia, BlockMediaVariant } from "./types";

export const MAX_PAGE_MEDIA = 100;

export function isMediaField(key: string): boolean {
  return key === "imageId" || key.endsWith("ImageId");
}

export function mediaId(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function blockMedia(data: BlockData, id: number | null | undefined): BlockMedia | null {
  const key = id === null || id === undefined ? null : String(id);

  return key !== null && Object.hasOwn(data.media, key) ? (data.media[key] ?? null) : null;
}

export function mediaSrcSet(media: Pick<BlockMedia, "variants">): string | undefined {
  const variants = [...media.variants].sort((a, b) => a.width - b.width);

  return variants.length === 0
    ? undefined
    : variants.map((variant) => `${variant.url} ${variant.width}w`).join(", ");
}

export function largestVariant(media: BlockMedia): BlockMediaVariant | null {
  return media.variants.reduce<BlockMediaVariant | null>(
    (largest, variant) => (largest === null || variant.width > largest.width ? variant : largest),
    null,
  );
}

export function focalPosition(media: Pick<BlockMedia, "focalPoint">): string | undefined {
  return media.focalPoint === null ? undefined : `${media.focalPoint.x}% ${media.focalPoint.y}%`;
}

export function imageAlt(custom: string | undefined, media: BlockMedia): string {
  const alt = custom?.trim() ?? "";

  return alt === "" ? media.alt : alt;
}
