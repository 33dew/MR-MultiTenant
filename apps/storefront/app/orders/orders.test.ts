import { describe, expect, it } from "vitest";

import { accountOrderHref, formatDateTime, orderProgress } from "./orders";

const placed = "2026-12-02T13:32:00Z";
const paid = "2026-12-02T13:35:00Z";

describe("orderProgress", () => {
  it("marks the placed step as current for a pending order", () => {
    expect(orderProgress({ status: "pending", placed_at: placed, paid_at: null })).toEqual([
      { label: "Złożone", state: "current", at: placed },
      { label: "Opłacone", state: "todo", at: null },
      { label: "W realizacji", state: "todo", at: null },
      { label: "Wysłane", state: "todo", at: null },
      { label: "Zrealizowane", state: "todo", at: null },
    ]);
  });

  it("marks earlier steps as done and keeps the payment time", () => {
    const steps = orderProgress({ status: "processing", placed_at: placed, paid_at: paid });

    expect(steps?.map((step) => step.state)).toEqual(["done", "done", "current", "todo", "todo"]);
    expect(steps?.[1]?.at).toBe(paid);
    expect(steps?.[2]?.at).toBeNull();
  });

  it("ends on the completed step", () => {
    const steps = orderProgress({ status: "completed", placed_at: placed, paid_at: paid });

    expect(steps?.at(-1)?.state).toBe("current");
    expect(steps?.filter((step) => step.state === "done")).toHaveLength(4);
  });

  it("has no progress for a cancelled order", () => {
    expect(orderProgress({ status: "cancelled", placed_at: placed, paid_at: null })).toBeNull();
  });
});

describe("order helpers", () => {
  it("encodes the order number in the account link", () => {
    expect(accountOrderHref("MT/1")).toBe("/konto/zamowienia/MT%2F1");
  });

  it("formats dates in Warsaw time and ignores invalid values", () => {
    expect(formatDateTime(null, "pl-PL")).toBeNull();
    expect(formatDateTime("nie-data", "pl-PL")).toBeNull();
    expect(formatDateTime(placed, "pl-PL")).toContain("14:32");
  });
});
