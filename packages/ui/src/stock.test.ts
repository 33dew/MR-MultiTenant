import { describe, expect, it } from "vitest";

import { LOW_STOCK_THRESHOLD, stockLabel, stockStatus } from "./stock";

describe("stockStatus", () => {
  it("maps the API availability onto the availability marks", () => {
    expect(stockStatus({ availability: "in_stock", stockQuantity: 40 })).toBe("in");
    expect(stockStatus({ availability: "made_to_order", stockQuantity: null })).toBe("order");
    expect(stockStatus({ availability: "out_of_stock", stockQuantity: 0 })).toBe("out");
  });

  it("warns when only a few pieces are left", () => {
    expect(stockStatus({ availability: "in_stock", stockQuantity: LOW_STOCK_THRESHOLD })).toBe(
      "low",
    );
    expect(stockStatus({ availability: "in_stock", stockQuantity: LOW_STOCK_THRESHOLD + 1 })).toBe(
      "in",
    );
  });

  it("treats untracked stock as available", () => {
    expect(stockStatus({ availability: "in_stock", stockQuantity: null })).toBe("in");
  });
});

describe("stockLabel", () => {
  it("names every state", () => {
    expect(stockLabel({ availability: "in_stock", stockQuantity: 12 })).toBe("W magazynie");
    expect(stockLabel({ availability: "in_stock", stockQuantity: 2 })).toBe("Zostały 2 szt.");
    expect(stockLabel({ availability: "made_to_order", stockQuantity: null })).toBe(
      "Na zamówienie",
    );
    expect(stockLabel({ availability: "out_of_stock", stockQuantity: 0 })).toBe("Brak");
  });
});

describe("lead time", () => {
  it("adds the lead time to a made to order label", () => {
    expect(
      stockLabel({ availability: "made_to_order", stockQuantity: null, leadTimeDays: 3 }),
    ).toBe("Na zamówienie · 3 dni");
    expect(
      stockLabel({ availability: "made_to_order", stockQuantity: null, leadTimeDays: 1 }),
    ).toBe("Na zamówienie · 1 dzień");
  });

  it("ignores the lead time of products in stock", () => {
    expect(stockLabel({ availability: "in_stock", stockQuantity: 9, leadTimeDays: 3 })).toBe(
      "W magazynie",
    );
  });
});
