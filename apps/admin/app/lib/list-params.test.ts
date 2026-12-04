import { describe, expect, it } from "vitest";

import { filterHref, pageHref, parseProductFilters } from "./list-params";

const params = (query: string) => new URLSearchParams(query);

describe("parseProductFilters", () => {
  it("defaults to every product on the first page", () => {
    expect(parseProductFilters(params(""))).toEqual({ search: "", status: null, page: 1 });
  });

  it("reads search, status and page", () => {
    expect(parseProductFilters(params("q=%20lampa%20&status=draft&page=3"))).toEqual({
      search: "lampa",
      status: "draft",
      page: 3,
    });
  });

  it("ignores an unknown status and a bad page", () => {
    expect(parseProductFilters(params("status=deleted&page=0"))).toEqual({
      search: "",
      status: null,
      page: 1,
    });
  });
});

describe("pageHref", () => {
  it("keeps the filters", () => {
    expect(pageHref(params("q=lampa&status=active"), 2)).toBe("?q=lampa&status=active&page=2");
  });

  it("drops the page parameter for the first page", () => {
    expect(pageHref(params("q=lampa&page=4"), 1)).toBe("?q=lampa");
    expect(pageHref(params("page=4"), 1)).toBe("?");
  });
});

describe("filterHref", () => {
  it("switches one filter, keeps the others and resets the page", () => {
    expect(filterHref(new URLSearchParams("q=anna&page=3"), "status", "paid")).toBe(
      "?q=anna&status=paid",
    );
    expect(filterHref(new URLSearchParams("status=paid"), "status", null)).toBe("?");
  });
});
