import { describe, expect, it } from "vitest";

import { blockSourcesKey, parseBlockSources } from "./block-sources";

describe("parseBlockSources", () => {
  it("keeps valid slugs and lists, merging lists by key with the largest limit", () => {
    expect(
      parseBlockSources({
        categories: ["uchwyty", "uchwyty", "Zła Kategoria"],
        products: ["uchwyt-na-telefon", 5],
        lists: [
          { source: "newest", limit: 4 },
          { source: "category", category: "uchwyty", limit: 3 },
          { source: "category", category: "uchwyty", limit: 8 },
          { source: "manual" },
          { source: "category", category: "../etc" },
        ],
      }),
    ).toEqual({
      categories: ["uchwyty"],
      products: ["uchwyt-na-telefon"],
      lists: [
        { key: "newest", source: "newest", category: null, limit: 4 },
        { key: "category:uchwyty", source: "category", category: "uchwyty", limit: 8 },
      ],
      media: [],
    });
  });

  it("keeps positive image ids once", () => {
    expect(parseBlockSources({ media: [3, 3, "4", 0, -2, 1.5, 7] }).media).toEqual([3, 7]);
  });

  it("clamps limits and ignores anything that is not an object", () => {
    expect(parseBlockSources({ lists: [{ source: "newest", limit: 500 }] }).lists).toEqual([
      { key: "newest", source: "newest", category: null, limit: 12 },
    ]);
    expect(parseBlockSources("[]")).toEqual({ categories: [], products: [], lists: [], media: [] });
  });
});

describe("blockSourcesKey", () => {
  it("does not depend on the order of the sources", () => {
    const first = parseBlockSources({
      products: ["a", "b"],
      lists: [
        { source: "newest", limit: 4 },
        { source: "category", category: "x", limit: 2 },
      ],
    });
    const second = parseBlockSources({
      products: ["b", "a"],
      lists: [
        { source: "category", category: "x", limit: 2 },
        { source: "newest", limit: 4 },
      ],
    });

    expect(blockSourcesKey(first)).toBe(blockSourcesKey(second));
    expect(blockSourcesKey(first)).not.toBe(
      blockSourcesKey(parseBlockSources({ products: ["a", "b"] })),
    );
    expect(blockSourcesKey(parseBlockSources({ media: [2, 1] }))).toBe(
      blockSourcesKey(parseBlockSources({ media: [1, 2] })),
    );
    expect(blockSourcesKey(parseBlockSources({ media: [1] }))).not.toBe(
      blockSourcesKey(parseBlockSources({})),
    );
  });
});
