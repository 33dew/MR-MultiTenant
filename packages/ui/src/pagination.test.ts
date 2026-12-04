import { describe, expect, it } from "vitest";

import { pageItems } from "./pagination";

describe("pageItems", () => {
  it("lists every page when there are few", () => {
    expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("collapses distant pages into gaps", () => {
    expect(pageItems(10, 20)).toEqual([1, "gap-1", 9, 10, 11, "gap-11", 20]);
  });

  it("fills a single missing page instead of a gap", () => {
    expect(pageItems(4, 20)).toEqual([1, 2, 3, 4, 5, "gap-5", 20]);
  });

  it("handles the edges", () => {
    expect(pageItems(1, 20)).toEqual([1, 2, "gap-2", 20]);
    expect(pageItems(20, 20)).toEqual([1, "gap-1", 19, 20]);
  });
});
