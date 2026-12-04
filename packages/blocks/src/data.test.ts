import { describe, expect, it } from "vitest";

import { anchorId, blockData, emptyBlockData, findCategory } from "./data";
import type { BlockCategory } from "./types";

function category(slug: string, children: BlockCategory[] = []): BlockCategory {
  return { slug, name: slug, href: `/c/${slug}`, children };
}

describe("anchorId", () => {
  it("turns a Polish heading into an anchor", () => {
    expect(anchorId("Gdzie w aucie?")).toBe("gdzie-w-aucie");
    expect(anchorId("dla kogo?")).toBe("dla-kogo");
    expect(anchorId("Zmierz kratkę nawiewu")).toBe("zmierz-kratke-nawiewu");
    expect(anchorId("Łamigłówki – żółte")).toBe("lamiglowki-zolte");
    expect(anchorId("")).toBe("");
  });
});

describe("findCategory", () => {
  it("finds a category anywhere in the tree", () => {
    const tree = [category("dom", [category("doniczki")]), category("biuro")];

    expect(findCategory(tree, "doniczki")?.href).toBe("/c/doniczki");
    expect(findCategory(tree, "biuro")?.slug).toBe("biuro");
    expect(findCategory(tree, "auto")).toBeNull();
  });
});

describe("blockData", () => {
  it("falls back to empty data when the metadata is missing or broken", () => {
    expect(blockData(undefined)).toEqual(emptyBlockData);
    expect(blockData({ preset: "neon", locale: 5, products: [] })).toEqual(emptyBlockData);
  });

  it("reads the data passed by the storefront", () => {
    const data = { ...emptyBlockData, preset: "auto", lists: { newest: ["a"] } };

    expect(blockData(data)).toEqual(data);
  });
});
