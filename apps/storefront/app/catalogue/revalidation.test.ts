import { describe, expect, it } from "vitest";

import { skipRevalidationOnListingChanges } from "./revalidation";

const url = (path: string) => new URL(path, "http://zabawki.multitenant.localhost");

describe("skipRevalidationOnListingChanges", () => {
  it("skips shared data when only sort, page or query change", () => {
    expect(
      skipRevalidationOnListingChanges({
        currentUrl: url("/c/pojazdy"),
        nextUrl: url("/c/pojazdy?sort=name&strona=2"),
        formMethod: undefined,
        defaultShouldRevalidate: true,
      }),
    ).toBe(false);
  });

  it("follows the default for an explicit revalidation on the same URL", () => {
    expect(
      skipRevalidationOnListingChanges({
        currentUrl: url("/c/pojazdy?sort=name"),
        nextUrl: url("/c/pojazdy?sort=name"),
        formMethod: undefined,
        defaultShouldRevalidate: true,
      }),
    ).toBe(true);
  });

  it("follows the default when the page changes", () => {
    expect(
      skipRevalidationOnListingChanges({
        currentUrl: url("/c/pojazdy"),
        nextUrl: url("/p/wywrotka"),
        formMethod: undefined,
        defaultShouldRevalidate: true,
      }),
    ).toBe(true);
  });

  it("revalidates after a mutation", () => {
    expect(
      skipRevalidationOnListingChanges({
        currentUrl: url("/szukaj?q=a"),
        nextUrl: url("/szukaj?q=b"),
        formMethod: "POST",
        defaultShouldRevalidate: true,
      }),
    ).toBe(true);
  });
});
