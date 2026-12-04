import { describe, expect, it } from "vitest";

import {
  addressLines,
  formatDate,
  formatDateTime,
  formatNumericDateTime,
  initials,
} from "./format";

describe("format", () => {
  it("shows dates in the shop's time zone", () => {
    expect(formatDateTime("2026-12-02T23:30:00Z")).toContain("3 gru 2026");
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("nonsense")).toBe("—");
  });

  it("prints compact numeric dates for tables", () => {
    expect(formatNumericDateTime("2026-12-02T15:58:00Z")).toBe("02.12.2026, 16:58");
    expect(formatDate("2026-12-02T23:30:00Z")).toBe("03.12.2026");
    expect(formatDate(null)).toBe("—");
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

  it("builds initials from the name, the e-mail when there is none", () => {
    expect(initials("Marek Nowak", "m@example.com")).toBe("MN");
    expect(initials("Anna Maria Kowalska", "a@example.com")).toBe("AM");
    expect(initials("", "zofia@example.com")).toBe("Z");
  });
});
