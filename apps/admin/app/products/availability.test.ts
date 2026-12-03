import { describe, expect, it } from "vitest";

import { availabilityLabel } from "./availability";

describe("availabilityLabel", () => {
  it.each([
    ["in_stock", 12, "12 szt."],
    ["out_of_stock", 0, "Brak w magazynie"],
    ["made_to_order", null, "Na zamówienie"],
  ] as const)("labels %s with stock %s as %s", (availability, stock, label) => {
    expect(availabilityLabel(availability, stock)).toBe(label);
  });
});
