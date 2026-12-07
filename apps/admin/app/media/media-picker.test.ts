import { describe, expect, it } from "vitest";

import { focalPointAt } from "./focal-point";
import type { MediaItem } from "./media-data";
import { mergeItems, replaceItems, selectArrived, toggleSelection } from "./media-picker";

function item(id: number, status: MediaItem["status"] = "ready"): MediaItem {
  return {
    id,
    url: `/m/${id}.webp`,
    alt: "",
    width: 800,
    height: 600,
    focal_point: null,
    variants: [],
    original_name: `${id}.jpg`,
    mime_type: "image/jpeg",
    size: 1000,
    status,
    created_at: null,
  };
}

describe("toggleSelection", () => {
  it("replaces the selection when only one image may be picked", () => {
    expect(toggleSelection([item(1)], item(2), false).map(({ id }) => id)).toEqual([2]);
  });

  it("adds and removes images in a multiple selection", () => {
    const selected = toggleSelection([item(1)], item(2), true);

    expect(selected.map(({ id }) => id)).toEqual([1, 2]);
    expect(toggleSelection(selected, item(1), true).map(({ id }) => id)).toEqual([2]);
  });
});

describe("unprocessed images", () => {
  it("cannot be selected", () => {
    expect(toggleSelection([item(1)], item(2, "processing"), true).map(({ id }) => id)).toEqual([
      1,
    ]);
    expect(toggleSelection([], item(3, "failed"), false)).toEqual([]);
  });

  it("are selected once processing finishes", () => {
    const arrived = [item(2), item(3, "failed")];

    expect(selectArrived([item(1)], arrived, true).map(({ id }) => id)).toEqual([1, 2]);
    expect(selectArrived([], arrived, false).map(({ id }) => id)).toEqual([2]);
    expect(selectArrived([item(1)], arrived, false).map(({ id }) => id)).toEqual([1]);
  });

  it("are refreshed in place", () => {
    const refreshed = replaceItems([item(1, "processing"), item(2)], [item(1)]);

    expect(refreshed.map(({ id, status }) => [id, status])).toEqual([
      [1, "ready"],
      [2, "ready"],
    ]);
  });
});

describe("mergeItems", () => {
  it("puts new images first without duplicates", () => {
    expect(mergeItems([item(1), item(2)], [item(3), item(2)]).map(({ id }) => id)).toEqual([
      3, 2, 1,
    ]);
  });
});

describe("focalPointAt", () => {
  it("converts a click into percentages of the image", () => {
    const box = { left: 100, top: 50, width: 200, height: 100 };

    expect(focalPointAt({ clientX: 150, clientY: 75 }, box)).toEqual({ x: 25, y: 25 });
    expect(focalPointAt({ clientX: 400, clientY: 0 }, box)).toEqual({ x: 100, y: 0 });
  });
});
