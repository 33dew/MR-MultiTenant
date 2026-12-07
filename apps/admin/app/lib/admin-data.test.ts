import { describe, expect, it } from "vitest";

import { type AdminCategory, descendantIds, findCategory, flattenCategories } from "./admin-data";

const category = (
  id: number,
  name: string,
  children: AdminCategory[] = [],
  parentId: number | null = null,
): AdminCategory => ({
  id,
  store_id: 1,
  parent_id: parentId,
  name,
  slug: name.toLowerCase(),
  position: 0,
  description: null,
  meta_title: null,
  meta_description: null,
  children,
});

const tree = [
  category(1, "Figurki", [category(2, "Fantasy", [category(5, "Smoki", [], 2)], 1)]),
  category(3, "Doniczki"),
];

describe("flattenCategories", () => {
  it("keeps the names of the ancestors", () => {
    expect(flattenCategories(tree).map(({ path }) => path.join(" › "))).toEqual([
      "Figurki",
      "Figurki › Fantasy",
      "Figurki › Fantasy › Smoki",
      "Doniczki",
    ]);
  });

  it("lists the tree depth-first with depth", () => {
    expect(flattenCategories(tree).map(({ category: item, depth }) => [item.name, depth])).toEqual([
      ["Figurki", 0],
      ["Fantasy", 1],
      ["Smoki", 2],
      ["Doniczki", 0],
    ]);
  });
});

describe("descendantIds", () => {
  it("includes the category and everything below it", () => {
    const figurki = tree[0];

    expect(figurki === undefined ? [] : [...descendantIds(figurki)]).toEqual([1, 2, 5]);
  });
});

describe("findCategory", () => {
  it("finds a nested category", () => {
    expect(findCategory(tree, 5)?.name).toBe("Smoki");
    expect(findCategory(tree, 42)).toBeUndefined();
  });
});
