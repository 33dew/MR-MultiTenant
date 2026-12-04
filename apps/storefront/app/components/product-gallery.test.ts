import { describe, expect, it } from "vitest";

import { mosaicTileWide } from "./product-gallery";

function layout(count: number): boolean[] {
  return Array.from({ length: count }, (_, index) => mosaicTileWide(index, count));
}

describe("mosaicTileWide", () => {
  it("widens the first image and keeps pairs below it", () => {
    expect(layout(5)).toEqual([true, false, false, false, false]);
  });

  it("widens the last image when it would be left alone in its row", () => {
    expect(layout(7)).toEqual([true, false, false, false, false, false, false]);
    expect(layout(8)).toEqual([true, false, false, false, false, false, false, true]);
  });
});
