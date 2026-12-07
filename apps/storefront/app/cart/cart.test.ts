import { ApiError } from "@multitenant/api-client";
import { describe, expect, it } from "vitest";

import {
  type Cart,
  type CartLine,
  canCheckOut,
  cartFailureMessage,
  claimNotice,
  matchesDisplayedCart,
  maxQuantity,
  mergePlan,
  parseCartCookie,
  parseCartVersion,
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
      lead_time_days: null,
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
  const KEY = "0b6f4c1e-7c55-4c1f-9d0a-2f3b6f1c9a10";
  const empty = { id: null, key: null };

  it("accepts a cart id and an idempotency key sealed for the same host", () => {
    expect(
      parseCartCookie(
        { id: CART_ID, key: KEY, host: "zabawki.multitenant.localhost" },
        "zabawki.multitenant.localhost",
      ),
    ).toEqual({ id: CART_ID, key: KEY });
  });

  it("keeps the key of a browser that has no cart yet and reads cookies without a key", () => {
    expect(parseCartCookie({ id: null, key: KEY, host: "a" }, "a")).toEqual({ id: null, key: KEY });
    expect(parseCartCookie({ id: CART_ID, host: "a" }, "a")).toEqual({ id: CART_ID, key: null });
  });

  it("rejects a cookie planted for another store and malformed values", () => {
    expect(
      parseCartCookie(
        { id: CART_ID, key: KEY, host: "auto.multitenant.localhost" },
        "zabawki.multitenant.localhost",
      ),
    ).toEqual(empty);
    expect(parseCartCookie({ id: "1; DROP", key: "x", host: "a" }, "a")).toEqual(empty);
    expect(parseCartCookie(CART_ID, "a")).toEqual(empty);
    expect(parseCartCookie(null, "a")).toEqual(empty);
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

describe("parseCartVersion", () => {
  it("reads a whole version number", () => {
    expect(parseCartVersion("0")).toBe(0);
    expect(parseCartVersion("17")).toBe(17);
  });

  it.each(["", "-1", "1.5", "abc", "1234567890"])("ignores %j", (value) => {
    expect(parseCartVersion(value)).toBeNull();
  });

  it("ignores a missing field", () => {
    expect(parseCartVersion(null)).toBeNull();
  });
});

describe("matchesDisplayedCart", () => {
  const current = { id: CART_ID, version: 4, total: { amount: 3500, currency: "PLN" as const } };
  const submitted = (values: Record<string, string>) => {
    const form = new FormData();

    for (const [name, value] of Object.entries({
      cart_id: CART_ID,
      cart_version: "4",
      cart_total: "3500",
      ...values,
    })) {
      form.set(name, value);
    }

    return form;
  };

  it("accepts the cart the customer saw", () => {
    expect(matchesDisplayedCart(current, submitted({}))).toBe(true);
  });

  it.each([
    ["another cart", { cart_id: "00000000-0000-4000-8000-000000000000" }],
    ["an older version", { cart_version: "3" }],
    ["a changed total", { cart_total: "3400" }],
    ["a missing version", { cart_version: "" }],
  ])("rejects %s", (_, values) => {
    expect(matchesDisplayedCart(current, submitted(values))).toBe(false);
  });

  it("lets the API check a cart the cookie no longer points to, but only with a version", () => {
    expect(matchesDisplayedCart(null, submitted({}))).toBe(true);
    expect(matchesDisplayedCart(null, submitted({ cart_version: "x" }))).toBe(false);
  });
});
