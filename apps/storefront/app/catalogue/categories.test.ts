import { describe, expect, it } from "vitest";

import { type Category, categoryHref, categoryPath } from "./categories";

const tree: Category[] = [
  {
    id: 1,
    name: "Figurki i modele",
    slug: "figurki-i-modele",
    children: [
      { id: 2, name: "Fantasy", slug: "figurki-fantasy", children: [] },
      {
        id: 3,
        name: "Architektura",
        slug: "architektura",
        children: [{ id: 9, name: "Mosty", slug: "mosty" }],
      },
    ],
  },
  { id: 4, name: "Doniczki", slug: "doniczki" },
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
