import { describe, expect, it } from "vitest";

import { galleryImages, wrapIndex } from "./blocks/gallery";
import { emptyBlockData } from "./data";
import { blockMedia, focalPosition, imageAlt, largestVariant, mediaSrcSet } from "./media";
import type { BlockMedia } from "./types";

const photo: BlockMedia = {
  id: 7,
  url: "/m/7/1600.webp",
  alt: "Smok z biblioteki",
  width: 1600,
  height: 1200,
  focalPoint: { x: 30, y: 60 },
  variants: [
    { width: 1600, height: 1200, url: "/m/7/1600.webp" },
    { width: 400, height: 300, url: "/m/7/400.webp" },
    { width: 800, height: 600, url: "/m/7/800.webp" },
  ],
};

const data = { ...emptyBlockData, media: { "7": photo } };

describe("media helpers", () => {
  it("builds a srcset from the smallest to the largest variant", () => {
    expect(mediaSrcSet(photo)).toBe("/m/7/400.webp 400w, /m/7/800.webp 800w, /m/7/1600.webp 1600w");
    expect(mediaSrcSet({ variants: [] })).toBeUndefined();
    expect(largestVariant(photo)?.width).toBe(1600);
  });

  it("finds an image by id and falls back to the library alt text", () => {
    expect(blockMedia(data, 7)).toBe(photo);
    expect(blockMedia(data, 8)).toBeNull();
    expect(blockMedia(data, null)).toBeNull();
    expect(imageAlt("  ", photo)).toBe("Smok z biblioteki");
    expect(imageAlt("Własny opis", photo)).toBe("Własny opis");
  });

  it("turns the focal point into an object position", () => {
    expect(focalPosition(photo)).toBe("30% 60%");
    expect(focalPosition({ focalPoint: null })).toBeUndefined();
  });
});

describe("gallery", () => {
  it("skips items whose image is missing", () => {
    const images = galleryImages(
      [
        { imageId: 7, alt: "", caption: " Na półce " },
        { imageId: 99, alt: "Usunięte", caption: "" },
        { imageId: null, alt: "", caption: "" },
      ],
      data,
    );

    expect(images).toEqual([{ key: "7-0", media: photo, alt: "Smok z biblioteki", caption: "Na półce" }]);
  });

  it("wraps around when moving past either end", () => {
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(1, 0)).toBe(0);
  });
});
