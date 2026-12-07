import { describe, expect, it } from "vitest";

import { type Category, categoryHref, categoryPath } from "./categories";

function category(id: number, name: string, slug: string, children?: Category[]): Category {
  return { id, name, slug, description: null, meta_title: null, meta_description: null, children };
}

const tree: Category[] = [
  category(1, "Figurki i modele", "figurki-i-modele", [
    category(2, "Fantasy", "figurki-fantasy", []),
    category(3, "Architektura", "architektura", [category(9, "Mosty", "mosty")]),
  ]),
  category(4, "Doniczki", "doniczki"),
];

describe("categoryPath", () => {
  it("returns the ancestors down to the category", () => {
    expect(categoryPath(tree, "mosty").map((category) => category.slug)).toEqual([
      "figurki-i-modele",
      "architektura",
      "mosty",
    ]);
  });

  it("finds a top-level category", () => {
    expect(categoryPath(tree, "doniczki").map((category) => category.id)).toEqual([4]);
  });

  it("returns nothing for an unknown slug", () => {
    expect(categoryPath(tree, "nope")).toEqual([]);
  });
});

describe("categoryHref", () => {
  it("encodes the slug", () => {
    expect(categoryHref({ slug: "lampy" })).toBe("/c/lampy");
    expect(categoryHref({ slug: "a/b" })).toBe("/c/a%2Fb");
  });
});
