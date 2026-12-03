import { describe, expect, it } from "vitest";

import { addressLines, formatDateTime } from "./format";

describe("format", () => {
  it("shows dates in the shop's time zone", () => {
    expect(formatDateTime("2026-12-02T23:30:00Z")).toContain("3 gru 2026");
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("nonsense")).toBe("—");
  });

  it("formats an address with the country name in Polish", () => {
    expect(
      addressLines({
        full_name: "Anna Nowak",
        street: "Kwiatowa 1",
        city: "Kraków",
        postal_code: "30-001",
        country_code: "DE",
        phone: null,
      }),
    ).toEqual(["Anna Nowak", "Kwiatowa 1", "30-001 Kraków", "Niemcy"]);
  });
});
