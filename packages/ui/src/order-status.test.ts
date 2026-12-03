import { describe, expect, it } from "vitest";

import { isOrderStatus, orderStatuses, orderStatusLabel, orderStatusTone } from "./order-status";

describe("order statuses", () => {
  it("has a Polish label and a tone for every status", () => {
    for (const status of orderStatuses) {
      expect(orderStatusLabel(status)).not.toBe("");
      expect(orderStatusTone(status)).toBeTruthy();
    }
  });

  it("labels statuses consistently", () => {
    expect(orderStatusLabel("pending")).toBe("Oczekuje na płatność");
    expect(orderStatusLabel("cancelled")).toBe("Anulowane");
    expect(orderStatusTone("completed")).toBe("success");
  });

  it("recognises only known statuses", () => {
    expect(isOrderStatus("shipped")).toBe(true);
    expect(isOrderStatus("lost")).toBe(false);
    expect(isOrderStatus(null)).toBe(false);
  });
});
