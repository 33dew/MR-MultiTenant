import { describe, expect, it } from "vitest";

import { newsletterExportHref, parseNewsletterFilters } from "./newsletter-data";

describe("parseNewsletterFilters", () => {
  it("reads the status, the search and the page", () => {
    expect(
      parseNewsletterFilters(new URLSearchParams({ status: "confirmed", q: "  anna ", page: "3" })),
    ).toEqual({ status: "confirmed", search: "anna", page: 3 });
  });

  it("ignores unknown statuses and bad pages", () => {
    expect(parseNewsletterFilters(new URLSearchParams({ status: "spam", page: "0" }))).toEqual({
      status: null,
      search: "",
      page: 1,
    });
  });
});

describe("newsletterExportHref", () => {
  it("exports the store with the current filters but without the page", () => {
    expect(newsletterExportHref(4, { status: "pending", search: "a@b.pl", page: 2 })).toBe(
      "/newsletter/4/export?status=pending&q=a%40b.pl",
    );
    expect(newsletterExportHref(4, { status: null, search: "", page: 1 })).toBe(
      "/newsletter/4/export",
    );
  });
});
