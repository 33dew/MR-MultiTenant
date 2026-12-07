import { describe, expect, it } from "vitest";

import type { MediaItem } from "~/media/media-data";

import { sharingImageOf, sharingImageWarning } from "./sharing-image-field";

const item: MediaItem = {
  id: 7,
  url: "/storage/media/a/original.jpg",
  alt: "Warsztat",
  width: 2400,
  height: 1260,
  focal_point: null,
  variants: [
    { width: 1600, height: 840, url: "/storage/media/a/1600.webp" },
    { width: 400, height: 210, url: "/storage/media/a/400.webp" },
  ],
  original_name: "warsztat.jpg",
  mime_type: "image/jpeg",
  size: 240_000,
  status: "ready",
  created_at: null,
};

describe("sharingImageOf", () => {
  it("keeps the id and shows the smallest variant as the thumbnail", () => {
    expect(sharingImageOf(item)).toEqual({
      id: 7,
      url: "/storage/media/a/400.webp",
      width: 2400,
      alt: "Warsztat",
    });
  });
});

describe("sharingImageWarning", () => {
  it("warns only about an image narrower than social previews need", () => {
    expect(sharingImageWarning({ width: 800 })).toContain("800 px");
    expect(sharingImageWarning({ width: 1200 })).toBeNull();
    expect(sharingImageWarning({ width: null })).toBeNull();
    expect(sharingImageWarning(null)).toBeNull();
  });
});
