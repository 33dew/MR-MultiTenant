import { describe, expect, it } from "vitest";

import { availabilityLabel, availabilityStatus } from "./availability";

describe("availabilityLabel", () => {
  it.each([
    ["in_stock", 12, "12 szt."],
    ["out_of_stock", 0, "Brak w magazynie"],
    ["made_to_order", null, "Na zamówienie"],
  ] as const)("labels %s with stock %s as %s", (availability, stock, label) => {
    expect(availabilityLabel(availability, stock)).toBe(label);
  });
});

describe("availabilityStatus", () => {
  it.each([
    ["in_stock", 12, "in"],
    ["in_stock", 2, "low"],
    ["out_of_stock", 0, "out"],
    ["made_to_order", null, "order"],
  ] as const)("marks %s with stock %s as %s", (availability, stock, status) => {
    expect(availabilityStatus(availability, stock)).toBe(status);
  });
});
