import { describe, expect, it } from "vitest";

import { gridProducts } from "./blocks/product-grid";
import { blockList, blockProduct, emptyBlockData } from "./data";
import type { BlockData, BlockProduct } from "./types";

const hex: BlockProduct = {
  slug: "hex",
  name: "Doniczka Hex",
  href: "/p/hex",
  price: { amount: 4500, currency: "PLN" },
  availability: "in_stock",
  stockQuantity: 5,
  image: null,
};

const data: BlockData = { ...emptyBlockData, products: { hex }, lists: { newest: ["hex"] } };

describe("block data lookups", () => {
  it.each(["constructor", "toString", "__proto__", "hasOwnProperty"])(
    "ignores inherited keys such as %s",
    (slug) => {
      expect(blockProduct(data, slug)).toBeNull();
      expect(blockList(data, slug)).toEqual([]);
    },
  );

  it("finds own products and lists", () => {
    expect(blockProduct(data, "hex")).toBe(hex);
    expect(blockList(data, "newest")).toEqual(["hex"]);
  });
});

describe("gridProducts", () => {
  it("skips picked products that were not loaded, including inherited names", () => {
    const products = gridProducts(
      {
        source: "manual",
        limit: 4,
        products: [{ product: "constructor" }, { product: "brak" }, { product: "hex" }],
      },
      data,
    );

    expect(products).toEqual([hex]);
  });

  it("uses the loaded list for the source", () => {
    expect(gridProducts({ source: "newest", limit: 4 }, data)).toEqual([hex]);
    expect(gridProducts({ source: "category", category: "toString", limit: 4 }, data)).toEqual([]);
  });
});
