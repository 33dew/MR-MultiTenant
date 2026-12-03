import { describe, expect, it } from "vitest";

import {
  listHref,
  paginationItems,
  parseListParams,
  parseSearchQuery,
  productCountLabel,
} from "./listing";

const params = (query: string) => new URLSearchParams(query);

describe("parseListParams", () => {
  it("defaults to the store order on the first page", () => {
    expect(parseListParams(params(""))).toEqual({ sort: "position", page: 1 });
  });

  it("reads a known sort and page", () => {
    expect(parseListParams(params("sort=-price&strona=3"))).toEqual({ sort: "-price", page: 3 });
  });

  it.each(["sort=random", "sort=", "sort=PRICE"])("ignores an unknown sort in %s", (query) => {
    expect(parseListParams(params(query)).sort).toBe("position");
  });

  it.each(["0", "-2", "1.5", "abc", "03", "", "99999999"])(
    "treats page %j as the first",
    (page) => {
      expect(parseListParams(params(`strona=${page}`)).page).toBe(1);
    },
  );
});

describe("parseSearchQuery", () => {
  it("trims and collapses whitespace", () => {
    expect(parseSearchQuery(params("q=%20%20uchwyt%20%20na%20telefon%20"))).toBe(
      "uchwyt na telefon",
    );
  });

  it("returns an empty query when missing", () => {
    expect(parseSearchQuery(params(""))).toBe("");
  });

  it("caps the length the API accepts", () => {
    expect(parseSearchQuery(params(`q=${"a".repeat(150)}`))).toHaveLength(100);
  });
});

describe("listHref", () => {
  it("keeps other parameters and drops defaults", () => {
    expect(listHref("/szukaj", params("q=lampa&sort=name&strona=2"), { page: 1 })).toBe(
      "/szukaj?q=lampa&sort=name",
    );
  });

  it("returns to the first page when the sort changes", () => {
    expect(listHref("/c/lampy", params("strona=4"), { sort: "newest" })).toBe(
      "/c/lampy?sort=newest",
    );
  });

  it("omits the default sort", () => {
    expect(listHref("/c/lampy", params("sort=name"), { sort: "position" })).toBe("/c/lampy");
  });

  it("sets a page", () => {
    expect(listHref("/c/lampy", params("sort=name"), { page: 3 })).toBe(
      "/c/lampy?sort=name&strona=3",
    );
  });
});

describe("paginationItems", () => {
  it("lists every page when there are few", () => {
    expect(paginationItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("collapses distant pages into gaps", () => {
    expect(paginationItems(10, 20)).toEqual([1, "gap-1", 9, 10, 11, "gap-11", 20]);
  });

  it("fills a single missing page instead of a gap", () => {
    expect(paginationItems(4, 20)).toEqual([1, 2, 3, 4, 5, "gap-5", 20]);
  });

  it("handles the edges", () => {
    expect(paginationItems(1, 20)).toEqual([1, 2, "gap-2", 20]);
    expect(paginationItems(20, 20)).toEqual([1, "gap-1", 19, 20]);
  });
});

describe("productCountLabel", () => {
  it.each([
    [0, "0 produktów"],
    [1, "1 produkt"],
    [3, "3 produkty"],
    [5, "5 produktów"],
    [12, "12 produktów"],
    [22, "22 produkty"],
    [25, "25 produktów"],
  ])("labels %i as %s", (total, label) => {
    expect(productCountLabel(total)).toBe(label);
  });
});
