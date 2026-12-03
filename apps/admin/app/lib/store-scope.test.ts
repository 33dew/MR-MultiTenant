import { describe, expect, it } from "vitest";

import {
  ALL_STORES,
  parseStoreScope,
  productLocation,
  scopeMatches,
  sectionPath,
} from "./store-scope";

describe("parseStoreScope", () => {
  const stores = [1, 2, 3];

  it("reads the all-stores option", () => {
    expect(parseStoreScope(ALL_STORES, stores)).toBeNull();
  });

  it("accepts an existing store id", () => {
    expect(parseStoreScope("2", stores)).toBe(2);
  });

  it.each(["9", "0", "-1", "1.5", "01", "", "abc"])("rejects %j", (value) => {
    expect(parseStoreScope(value, stores)).toBeUndefined();
  });

  it("rejects a missing value", () => {
    expect(parseStoreScope(null, stores)).toBeUndefined();
  });
});

describe("sectionPath", () => {
  it.each([
    ["/products/12", "/products"],
    ["/categories?x=1", "/categories"],
    ["/stores", "/stores"],
    ["/", "/"],
  ])("maps %s to its section %s", (path, section) => {
    expect(sectionPath(path)).toBe(section);
  });

  it.each(["//evil.example", "https://evil.example/products", "/\\evil.example", "products", null])(
    "falls back to the dashboard for %j",
    (value) => {
      expect(sectionPath(value)).toBe("/");
    },
  );
});

describe("scopeMatches", () => {
  it("accepts a form rendered for the current store", () => {
    expect(scopeMatches("2", 2)).toBe(true);
  });

  it("rejects a form rendered for another store in a second tab", () => {
    expect(scopeMatches("1", 2)).toBe(false);
    expect(scopeMatches(null, 2)).toBe(false);
  });
});

describe("productLocation", () => {
  const product = { id: 7, stores: [{ id: 1 }, { id: 3 }] };

  it("opens the product when it is visible in the current scope", () => {
    expect(productLocation(product, null)).toBe("/products/7");
    expect(productLocation(product, 3)).toBe("/products/7");
  });

  it("goes back to the list when the product left the selected store", () => {
    expect(productLocation(product, 2)).toBe("/products");
    expect(productLocation({ id: 8 }, 2)).toBe("/products");
  });
});
