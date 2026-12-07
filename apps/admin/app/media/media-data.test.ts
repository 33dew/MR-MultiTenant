import { describe, expect, it } from "vitest";

import {
  fileProblem,
  formatBytes,
  isSelectable,
  MEDIA_MAX_BYTES,
  mediaLabel,
  parseMediaFilters,
  parseMediaIds,
  thumbnailUrl,
  uploadBatches,
} from "./media-data";

describe("parseMediaFilters", () => {
  it("trims the search and keeps a valid page", () => {
    expect(parseMediaFilters(new URLSearchParams("q=%20smok%20&page=3"))).toEqual({
      search: "smok",
      page: 3,
    });
  });

  it("falls back to the first page", () => {
    expect(parseMediaFilters(new URLSearchParams("page=0")).page).toBe(1);
    expect(parseMediaFilters(new URLSearchParams("page=abc")).page).toBe(1);
    expect(parseMediaFilters(new URLSearchParams()).search).toBe("");
  });
});

describe("parseMediaIds", () => {
  it("keeps positive integer ids once, up to the limit", () => {
    expect(parseMediaIds(["4", "4", "0", "-1", "x", 5, "7", "9"], 3)).toEqual([4, 7, 9]);
  });
});

describe("fileProblem", () => {
  it("accepts raster images within the size limit", () => {
    expect(fileProblem({ name: "a.avif", type: "image/avif", size: 1000 })).toBeNull();
  });

  it("names the file that cannot be uploaded", () => {
    expect(fileProblem({ name: "logo.svg", type: "image/svg+xml", size: 10 })).toContain(
      "logo.svg",
    );
    expect(
      fileProblem({ name: "duzy.jpg", type: "image/jpeg", size: MEDIA_MAX_BYTES + 1 }),
    ).toContain("10 MB");
  });
});

describe("media labels", () => {
  it("formats sizes in kilobytes and megabytes", () => {
    expect(formatBytes(200)).toBe("1 KB");
    expect(formatBytes(150 * 1024)).toBe("150 KB");
    expect(formatBytes(2.5 * 1024 * 1024)).toBe("2,5 MB");
  });

  it("uses the smallest variant as the thumbnail", () => {
    expect(
      thumbnailUrl({
        url: "/m/1600.webp",
        variants: [
          { width: 1600, height: 900, url: "/m/1600.webp" },
          { width: 400, height: 225, url: "/m/400.webp" },
        ],
      }),
    ).toBe("/m/400.webp");
    expect(thumbnailUrl({ url: "/m/original.png", variants: [] })).toBe("/m/original.png");
    expect(thumbnailUrl({ url: null, variants: [] })).toBeNull();
  });

  it("lets only processed images be picked", () => {
    expect(isSelectable({ status: "ready" })).toBe(true);
    expect(isSelectable({ status: "processing" })).toBe(false);
    expect(isSelectable({ status: "failed" })).toBe(false);
  });

  it("splits uploads into requests that fit the body limit", () => {
    const sizes = (batches: Array<Array<{ size: number }>>) =>
      batches.map((batch) => batch.map(({ size }) => size));

    expect(sizes(uploadBatches([{ size: 9 }, { size: 9 }, { size: 9 }, { size: 3 }], 20))).toEqual([
      [9, 9],
      [9, 3],
    ]);
    expect(sizes(uploadBatches([{ size: 25 }, { size: 1 }], 20))).toEqual([[25], [1]]);
    expect(uploadBatches([], 20)).toEqual([]);
  });

  it("prefers the alt text over the file name", () => {
    expect(mediaLabel({ alt: "Smok", original_name: "smok.jpg" })).toBe("Smok");
    expect(mediaLabel({ alt: " ", original_name: "smok.jpg" })).toBe("smok.jpg");
  });
});
