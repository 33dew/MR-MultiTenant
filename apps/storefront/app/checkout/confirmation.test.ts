import { describe, expect, it } from "vitest";

import {
  dropLastItem,
  MAX_CONFIRMATION_ITEMS,
  type Order,
  parseConfirmation,
  toConfirmation,
} from "./confirmation";

const money = (amount: number) => ({ amount, currency: "PLN" as const });

function order(itemCount: number): Order {
  return {
    number: "ZAB-2026-000001",
    status: "pending",
    email: "anna@example.com",
    currency: "PLN",
    subtotal: money(5000),
    shipping: money(1500),
    total: money(6500),
    shipping_address: {
      full_name: "Anna Nowak",
      street: "Kwiatowa 1",
      city: "Kraków",
      postal_code: "30-001",
      country_code: "PL",
      phone: null,
    },
    items: Array.from({ length: itemCount }, (_, index) => ({
      id: index + 1,
      product_id: index + 1,
      name: index === 0 ? "x".repeat(200) : `Produkt ${index + 1}`,
      sku: `SKU-${index + 1}`,
      unit_price: money(500),
      quantity: 1,
      total: money(500),
    })),
    placed_at: "2026-12-03T10:00:00+00:00",
    paid_at: null,
  };
}

describe("order confirmation", () => {
  it("keeps a compact snapshot that survives the cookie round trip", () => {
    const confirmation = toConfirmation(order(2));

    expect(parseConfirmation(JSON.parse(JSON.stringify(confirmation)))).toEqual(confirmation);
    expect(confirmation.items[0]?.name.length).toBeLessThanOrEqual(80);
  });

  it("caps the number of lines it stores", () => {
    const confirmation = toConfirmation(order(MAX_CONFIRMATION_ITEMS + 3));

    expect(confirmation.items).toHaveLength(MAX_CONFIRMATION_ITEMS);
    expect(confirmation.moreItems).toBe(3);
  });

  it("rejects malformed snapshots", () => {
    const confirmation = toConfirmation(order(1));

    expect(parseConfirmation(null)).toBeNull();
    expect(
      parseConfirmation({ ...confirmation, total: { amount: "65", currency: "PLN" } }),
    ).toBeNull();
    expect(parseConfirmation({ ...confirmation, items: [{ name: "A" }] })).toBeNull();
    expect(parseConfirmation({ ...confirmation, address: { full_name: "A" } })).toBeNull();
  });
});

describe("dropLastItem", () => {
  it("moves the last line into the count of further lines", () => {
    const confirmation = toConfirmation(order(3));
    const smaller = dropLastItem(confirmation);

    expect(smaller.items).toHaveLength(2);
    expect(smaller.moreItems).toBe(1);
    expect(dropLastItem(dropLastItem(dropLastItem(smaller))).items).toHaveLength(0);
  });
});
