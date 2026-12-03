import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import {
  type Cart,
  type CartLine,
  canCheckOut,
  cartFailureMessage,
  cartFingerprint,
  claimNotice,
  maxQuantity,
  mergePlan,
  parseCartCookie,
  parseProductId,
  parseQuantity,
  problemLines,
} from "./cart";

const CART_ID = "9b2f7d0e-3c4a-4e1b-8f5d-6a7b8c9d0e1f";

function line(productId: number, quantity: number, overrides: Partial<CartLine> = {}): CartLine {
  return {
    product_id: productId,
    name: `Produkt ${productId}`,
    product: {
      id: productId,
      slug: `produkt-${productId}`,
      name: `Produkt ${productId}`,
      sku: `SKU-${productId}`,
      price: { amount: 1000, currency: "PLN" },
      availability: "in_stock",
      stock_quantity: 10,
    },
    quantity,
    unit_price: { amount: 1000, currency: "PLN" },
    total: { amount: 1000 * quantity, currency: "PLN" },
    is_available: true,
    problem: null,
    ...overrides,
  };
}

function cart(items: CartLine[]): Pick<Cart, "items"> {
  return { items };
}

describe("parseCartCookie", () => {
  it("accepts a cart id sealed for the same host", () => {
    expect(
      parseCartCookie(
        { id: CART_ID, host: "zabawki.multitenant.localhost" },
        "zabawki.multitenant.localhost",
      ),
    ).toBe(CART_ID);
  });

  it("rejects a cookie planted for another store and malformed values", () => {
    expect(
      parseCartCookie(
        { id: CART_ID, host: "auto.multitenant.localhost" },
        "zabawki.multitenant.localhost",
      ),
    ).toBeNull();
    expect(parseCartCookie({ id: "1; DROP", host: "a" }, "a")).toBeNull();
    expect(parseCartCookie(CART_ID, "a")).toBeNull();
    expect(parseCartCookie(null, "a")).toBeNull();
  });
});

describe("maxQuantity", () => {
  it("caps tracked stock and the per-line limit", () => {
    expect(maxQuantity({ availability: "in_stock", stock_quantity: 3 })).toBe(3);
    expect(maxQuantity({ availability: "in_stock", stock_quantity: 500 })).toBe(99);
  });

  it("allows only the per-line limit for made to order products", () => {
    expect(maxQuantity({ availability: "made_to_order", stock_quantity: null })).toBe(99);
  });

  it("does not allow buying an out of stock product", () => {
    expect(maxQuantity({ availability: "out_of_stock", stock_quantity: 0 })).toBe(0);
  });
});

describe("form parsing", () => {
  it.each([
    ["1", 1],
    [" 99 ", 99],
    ["0", null],
    ["100", null],
    ["1.5", null],
    ["-1", null],
    ["", null],
  ])("reads quantity %j as %j", (value, expected) => {
    expect(parseQuantity(value)).toBe(expected);
  });

  it("reads only positive integer product ids", () => {
    expect(parseProductId("42")).toBe(42);
    expect(parseProductId("0")).toBeNull();
    expect(parseProductId("4e2")).toBeNull();
    expect(parseProductId(null)).toBeNull();
  });
});

describe("problems", () => {
  it("lists the lines that block the checkout", () => {
    const blocked = cart([
      line(1, 1),
      line(2, 5, { problem: "insufficient_stock" }),
      line(3, 1, { problem: "unavailable", product: null, unit_price: null, total: null }),
    ]);

    expect(problemLines(blocked).map((item) => item.product_id)).toEqual([2, 3]);
    expect(canCheckOut(blocked)).toBe(false);
  });

  it("allows the checkout of a non-empty cart without problems", () => {
    expect(canCheckOut(cart([line(1, 2)]))).toBe(true);
    expect(canCheckOut(cart([]))).toBe(false);
  });
});

describe("mergePlan", () => {
  it("adds guest lines the customer cart does not have", () => {
    expect(mergePlan(cart([line(1, 2)]), cart([]))).toEqual([
      { kind: "add", productId: 1, quantity: 2 },
    ]);
  });

  it("sums quantities of the same product, capped by the stock", () => {
    expect(mergePlan(cart([line(1, 6)]), cart([line(1, 7)]))).toEqual([
      { kind: "set", productId: 1, quantity: 10 },
    ]);
  });

  it("skips lines that cannot be bought and lines already at the cap", () => {
    const guest = cart([
      line(1, 1, { problem: "unavailable", product: null }),
      line(2, 3),
      line(3, 4, { problem: "insufficient_stock" }),
    ]);

    expect(mergePlan(guest, cart([line(2, 10)]))).toEqual([]);
  });
});

describe("messages", () => {
  it("uses the API's translated validation message", () => {
    const error = new ApiError(422, "Invalid", { quantity: ["Ilość może wynosić najwyżej 3."] });

    expect(cartFailureMessage(error)).toBe("Ilość może wynosić najwyżej 3.");
  });

  it("leaves other failures to the caller", () => {
    expect(cartFailureMessage(new ApiError(500, "Server Error"))).toBeNull();
    expect(cartFailureMessage(new Error("boom"))).toBeNull();
  });

  it("tells the customer what happened to the guest cart", () => {
    expect(claimNotice(null)).toBe("");
    expect(claimNotice({ moved: 0, failed: 0 })).toBe("");
    expect(claimNotice({ moved: 2, failed: 0 })).toContain("czekają");
    expect(claimNotice({ moved: 1, failed: 1 })).toContain("Sprawdź koszyk");
  });
});

describe("cartFingerprint", () => {
  const base = {
    id: CART_ID,
    items: [line(1, 2)],
    total: { amount: 3500, currency: "PLN" as const },
  };

  it("stays the same for the same cart", () => {
    expect(cartFingerprint(base)).toBe(cartFingerprint({ ...base, items: [line(1, 2)] }));
  });

  it("changes with the quantity, the price, the total or another cart", () => {
    const fingerprint = cartFingerprint(base);

    expect(cartFingerprint({ ...base, items: [line(1, 3)] })).not.toBe(fingerprint);
    expect(
      cartFingerprint({
        ...base,
        items: [line(1, 2, { unit_price: { amount: 900, currency: "PLN" } })],
      }),
    ).not.toBe(fingerprint);
    expect(cartFingerprint({ ...base, total: { amount: 1, currency: "PLN" } })).not.toBe(
      fingerprint,
    );
    expect(cartFingerprint({ ...base, id: "00000000-0000-4000-8000-000000000000" })).not.toBe(
      fingerprint,
    );
  });
});
