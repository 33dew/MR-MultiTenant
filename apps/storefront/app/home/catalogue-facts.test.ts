import { describe, expect, it } from "vitest";

import type { ProductAvailability } from "~/catalogue/product";

import { catalogueFacts } from "./catalogue-facts";

const product = (amount: number, availability: ProductAvailability = "in_stock") => ({
  price: { amount, currency: "PLN" as const },
  availability,
});

describe("catalogueFacts", () => {
  it("finds the lowest price and counts made-to-order products in a full sample", () => {
    expect(
      catalogueFacts(
        [product(4900), product(2900, "made_to_order"), product(8900, "made_to_order")],
        3,
      ),
    ).toEqual({
      total: 3,
      lowestPrice: { amount: 2900, currency: "PLN" },
      madeToOrder: 2,
    });
  });

  it("leaves the made-to-order count out when the sample misses products", () => {
    expect(catalogueFacts([product(1900, "made_to_order")], 60)).toEqual({
      total: 60,
      lowestPrice: { amount: 1900, currency: "PLN" },
      madeToOrder: null,
    });
  });

  it("takes the lowest price from products that can be bought", () => {
    expect(
      catalogueFacts([product(900, "out_of_stock"), product(3900), product(5900)], 3).lowestPrice,
    ).toEqual({ amount: 3900, currency: "PLN" });
  });

  it("has no price when every product in the sample is sold out", () => {
    expect(catalogueFacts([product(900, "out_of_stock")], 60).lowestPrice).toBeNull();
  });

  it("has no price for an empty catalogue", () => {
    expect(catalogueFacts([], 0)).toEqual({ total: 0, lowestPrice: null, madeToOrder: 0 });
  });
});
