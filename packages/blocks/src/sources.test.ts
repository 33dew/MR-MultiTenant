import { describe, expect, it } from "vitest";

import { normalizePage } from "./defaults";
import { MAX_PAGE_MEDIA } from "./media";
import {
  collectBlockSources,
  exceedsMediaLimit,
  gridLimit,
  MAX_GRID_PRODUCTS,
  MAX_PAGE_LISTS,
  MAX_PAGE_PRODUCTS,
  pageMediaIds,
} from "./sources";

function page(content: unknown[]) {
  return normalizePage({ root: { props: {} }, content });
}

function grid(id: string, props: Record<string, unknown>) {
  return { type: "ProductGrid", props: { id, ...props } };
}

describe("collectBlockSources", () => {
  it("collects categories, picked products and product lists once", () => {
    const sources = collectBlockSources(
      page([
        {
          type: "CategoryTiles",
          props: {
            id: "tiles",
            items: [
              { category: "dom", description: "" },
              { category: "dom", description: "" },
              { category: " ", description: "" },
              { category: "biuro", description: "" },
            ],
          },
        },
        grid("picked", {
          source: "manual",
          products: [{ product: "smok" }, { product: "lampka" }, { product: "smok" }],
          limit: 4,
        }),
        grid("new", { source: "newest", limit: 4 }),
        grid("new-again", { source: "newest", limit: 8 }),
        grid("pots", { source: "category", category: "doniczki", limit: 6 }),
      ]),
    );

    expect(sources).toEqual({
      categories: ["dom", "biuro"],
      products: ["smok", "lampka"],
      lists: [
        { key: "newest", source: "newest", category: null, limit: 8 },
        { key: "category:doniczki", source: "category", category: "doniczki", limit: 6 },
      ],
      media: [],
    });
  });

  it("only takes as many picked products as the block shows", () => {
    const sources = collectBlockSources(
      page([
        grid("picked", {
          source: "manual",
          products: [{ product: "a" }, { product: "b" }, { product: "c" }],
          limit: 2,
        }),
      ]),
    );

    expect(sources.products).toEqual(["a", "b"]);
  });

  it("skips a category list without a category", () => {
    const sources = collectBlockSources(page([grid("pots", { source: "category", category: "" })]));

    expect(sources.lists).toEqual([]);
  });

  it("returns nothing for a page without data blocks", () => {
    expect(
      collectBlockSources(page([{ type: "Banner", props: { id: "b", title: "Promocja" } }])),
    ).toEqual({ categories: [], products: [], lists: [], media: [] });
  });
});

describe("gridLimit", () => {
  it("keeps the limit between one and the grid maximum", () => {
    expect(gridLimit(0)).toBe(1);
    expect(gridLimit(6)).toBe(6);
    expect(gridLimit(99)).toBe(MAX_GRID_PRODUCTS);
    expect(gridLimit(2.5)).toBe(4);
    expect(gridLimit("8")).toBe(4);
  });
});

describe("page source limits", () => {
  it("caps picked products and product lists for one page", () => {
    const picked = Array.from({ length: 10 }, (_, block) =>
      grid(`picked-${block}`, {
        source: "manual",
        limit: MAX_GRID_PRODUCTS,
        products: Array.from({ length: MAX_GRID_PRODUCTS }, (_, item) => ({
          product: `p-${block}-${item}`,
        })),
      }),
    );
    const lists = Array.from({ length: 20 }, (_, block) =>
      grid(`list-${block}`, { source: "category", category: `c-${block}` }),
    );
    const sources = collectBlockSources(page([...picked, ...lists]));

    expect(sources.products).toHaveLength(MAX_PAGE_PRODUCTS);
    expect(sources.lists).toHaveLength(MAX_PAGE_LISTS);
  });
});

describe("collectBlockSources media", () => {
  it("collects image ids of every block and gallery item once", () => {
    const sources = collectBlockSources(
      page([
        { type: "Hero", props: { id: "hero", title: "Hej", imageId: 4 } },
        {
          type: "Gallery",
          props: {
            id: "gallery",
            items: [
              { imageId: 5, alt: "", caption: "" },
              { imageId: 4, alt: "", caption: "" },
              { imageId: "6", alt: "", caption: "" },
              { imageId: -1, alt: "", caption: "" },
            ],
          },
        },
        { type: "TextImage", props: { id: "text", title: "Tekst", imageId: null } },
      ]),
    );

    expect(sources.media).toEqual([4, 5]);
  });
});

describe("page media limit", () => {
  const gallery = (count: number) =>
    page([
      {
        type: "Gallery",
        props: {
          id: "gallery",
          items: Array.from({ length: count }, (_, index) => ({
            imageId: index + 1,
            alt: "",
            caption: "",
          })),
        },
      },
    ]);

  it("counts every image of the page", () => {
    expect(pageMediaIds(gallery(MAX_PAGE_MEDIA + 1))).toHaveLength(MAX_PAGE_MEDIA + 1);
    expect(collectBlockSources(gallery(MAX_PAGE_MEDIA + 1)).media).toHaveLength(MAX_PAGE_MEDIA);
  });

  it("matches the limit of the API", () => {
    expect(exceedsMediaLimit(gallery(MAX_PAGE_MEDIA))).toBe(false);
    expect(exceedsMediaLimit(gallery(MAX_PAGE_MEDIA + 1))).toBe(true);
  });
});
