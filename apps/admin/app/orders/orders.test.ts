import { describe, expect, it } from "vitest";

import { hasOrderFilters, orderQuery, parseDate, parseOrderFilters } from "./order-filters";
import { needsConfirmation, parseTransition, transitionLabel } from "./order-status";

describe("parseOrderFilters", () => {
  it("reads all filters from the URL", () => {
    const filters = parseOrderFilters(
      new URLSearchParams(
        "q=  AUTO-2026  &status=paid&od=2026-11-01&do=2026-11-30&klient=4&page=2",
      ),
    );

    expect(filters).toEqual({
      search: "AUTO-2026",
      status: "paid",
      dateFrom: "2026-11-01",
      dateTo: "2026-11-30",
      customerId: 4,
      page: 2,
    });
    expect(hasOrderFilters(filters)).toBe(true);
  });

  it("ignores invalid values instead of sending them to the API", () => {
    const filters = parseOrderFilters(
      new URLSearchParams("status=lost&od=2026-02-30&do=yesterday&klient=0&page=-1"),
    );

    expect(filters).toEqual({
      search: "",
      status: null,
      dateFrom: null,
      dateTo: null,
      customerId: null,
      page: 1,
    });
    expect(hasOrderFilters(filters)).toBe(false);
  });

  it("swaps a reversed date range", () => {
    const filters = parseOrderFilters(new URLSearchParams("od=2026-12-01&do=2026-11-01"));

    expect([filters.dateFrom, filters.dateTo]).toEqual(["2026-11-01", "2026-12-01"]);
  });

  it("builds the API query without empty filters", () => {
    expect(orderQuery(parseOrderFilters(new URLSearchParams("status=shipped")), 25)).toEqual({
      search: undefined,
      status: "shipped",
      date_from: undefined,
      date_to: undefined,
      customer_id: undefined,
      page: 1,
      per_page: 25,
    });
  });
});

describe("parseDate", () => {
  it("accepts real calendar dates only", () => {
    expect(parseDate("2028-02-29")).toBe("2028-02-29");
    expect(parseDate("2026-02-29")).toBeNull();
    expect(parseDate("2026-13-01")).toBeNull();
    expect(parseDate(null)).toBeNull();
  });
});

describe("transitions", () => {
  it("accepts only a status the API allows for this order", () => {
    expect(parseTransition("shipped", ["shipped", "cancelled"])).toBe("shipped");
    expect(parseTransition("completed", ["shipped", "cancelled"])).toBeNull();
    expect(parseTransition(null, ["shipped"])).toBeNull();
  });

  it("asks for confirmation only before cancelling", () => {
    expect(needsConfirmation("cancelled")).toBe(true);
    expect(needsConfirmation("shipped")).toBe(false);
    expect(transitionLabel("paid")).toBe("Oznacz jako opłacone");
  });
});
