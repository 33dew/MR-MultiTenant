import { describe, expect, it } from "vitest";

import {
  activeFilters,
  clearFiltersHref,
  filterQuery,
  filtersSearch,
  formatPriceParam,
  hasFilters,
  listHref,
  listingSeo,
  NO_FILTERS,
  parseListFilters,
  parseListParams,
  parseSearchQuery,
  productCountLabel,
  withoutFilterHref,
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

describe("parseListFilters", () => {
  it("has no filters by default", () => {
    expect(parseListFilters(params(""))).toEqual(NO_FILTERS);
    expect(hasFilters(NO_FILTERS)).toBe(false);
  });

  it("reads the availability and the price range in zloty", () => {
    expect(
      parseListFilters(
        params("dostepnosc=na-zamowienie&dostepnosc=w-magazynie&cena-od=20&cena-do=49,99"),
      ),
    ).toEqual({ availability: ["in_stock", "made_to_order"], priceMin: 2000, priceMax: 4999 });
  });

  it("ignores unknown values and malformed prices", () => {
    expect(parseListFilters(params("dostepnosc=wkrotce&cena-od=abc&cena-do=-5"))).toEqual(
      NO_FILTERS,
    );
  });

  it("treats every availability as no availability filter", () => {
    expect(
      parseListFilters(
        params("dostepnosc=w-magazynie&dostepnosc=na-zamowienie&dostepnosc=niedostepne"),
      ).availability,
    ).toEqual([]);
  });

  it("swaps a reversed price range", () => {
    expect(parseListFilters(params("cena-od=100&cena-do=20"))).toMatchObject({
      priceMin: 2000,
      priceMax: 10000,
    });
  });
});

describe("filterQuery", () => {
  it("maps the filters onto the API parameters", () => {
    expect(
      filterQuery({ availability: ["made_to_order"], priceMin: 2000, priceMax: null }),
    ).toEqual({ "availability[]": ["made_to_order"], price_min: 2000, price_max: undefined });
    expect(filterQuery(NO_FILTERS)).toEqual({
      "availability[]": undefined,
      price_min: undefined,
      price_max: undefined,
    });
  });
});

describe("filter links", () => {
  const current = params(
    "q=smok&dostepnosc=w-magazynie&dostepnosc=na-zamowienie&cena-od=20&strona=3",
  );

  const filters = parseListFilters(current);

  it("removes one filter and goes back to the first page", () => {
    expect(
      withoutFilterHref("/szukaj", current, filters, { kind: "availability", value: "in_stock" }),
    ).toBe("/szukaj?q=smok&dostepnosc=na-zamowienie&cena-od=20");
    expect(withoutFilterHref("/szukaj", current, filters, { kind: "price-min" })).toBe(
      "/szukaj?q=smok&dostepnosc=w-magazynie&dostepnosc=na-zamowienie",
    );
  });

  it("builds the chip links from the normalised filters of a reversed price range", () => {
    const reversed = params("cena-od=100&cena-do=10,5&dostepnosc=w-magazynie&dostepnosc=xyz");
    const normalised = parseListFilters(reversed);

    expect(normalised).toMatchObject({ priceMin: 1050, priceMax: 10000 });
    expect(withoutFilterHref("/katalog", reversed, normalised, { kind: "price-min" })).toBe(
      "/katalog?dostepnosc=w-magazynie&cena-do=100",
    );
    expect(withoutFilterHref("/katalog", reversed, normalised, { kind: "price-max" })).toBe(
      "/katalog?dostepnosc=w-magazynie&cena-od=10.50",
    );
  });

  it("carries the filters to another listing", () => {
    expect(filtersSearch(filters)).toBe(
      "?dostepnosc=w-magazynie&dostepnosc=na-zamowienie&cena-od=20",
    );
    expect(filtersSearch(NO_FILTERS)).toBe("");
  });

  it("clears every filter but keeps the search and the sort", () => {
    expect(clearFiltersHref("/szukaj", params(`${current}&sort=name`))).toBe(
      "/szukaj?q=smok&sort=name",
    );
  });

  it("lists the active filters in a stable order", () => {
    expect(activeFilters(parseListFilters(current))).toEqual([
      { kind: "availability", value: "in_stock" },
      { kind: "availability", value: "made_to_order" },
      { kind: "price-min" },
    ]);
  });

  it("writes prices without needless decimals", () => {
    expect(formatPriceParam(2000)).toBe("20");
    expect(formatPriceParam(4999)).toBe("49.99");
  });
});

describe("listingSeo", () => {
  it("makes a paginated page canonical to itself", () => {
    expect(listingSeo("/c/lampki", { sort: "position", page: 1 }, NO_FILTERS)).toEqual({
      canonicalPath: "/c/lampki",
      noindex: false,
    });
    expect(listingSeo("/c/lampki", { sort: "position", page: 3 }, NO_FILTERS)).toEqual({
      canonicalPath: "/c/lampki?strona=3",
      noindex: false,
    });
  });

  it("keeps filtered and sorted variants out of the index with a clean canonical", () => {
    const filtered = parseListFilters(params("dostepnosc=w-magazynie"));

    expect(listingSeo("/c/lampki", { sort: "position", page: 2 }, filtered)).toEqual({
      canonicalPath: "/c/lampki",
      noindex: true,
    });
    expect(listingSeo("/c/lampki", { sort: "-price", page: 1 }, NO_FILTERS)).toEqual({
      canonicalPath: "/c/lampki",
      noindex: true,
    });
  });
});
