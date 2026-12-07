import { describe, expect, it } from "vitest";

import { permanentRedirect, redirectBeyondLastPage, redirectToCanonical } from "./catalogue.server";

function thrown(callback: () => void): Response {
  try {
    callback();
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }

    throw error;
  }

  throw new Error("Expected a redirect");
}

describe("permanentRedirect", () => {
  it("moves the page for good without letting the browser cache the move", () => {
    const response = permanentRedirect("/p/lampka?sort=name");

    expect(response.status).toBe(301);
    expect(response.headers.get("Location")).toBe("/p/lampka?sort=name");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("redirectToCanonical", () => {
  it.each(["/KATALOG", "/katalog/", "/k%61talog"])(
    "sends %s to the canonical address with the query",
    (pathname) => {
      const response = thrown(() =>
        redirectToCanonical(new URL(`http://druk3d.test${pathname}?strona=2`), "/katalog"),
      );

      expect(response.status).toBe(301);
      expect(response.headers.get("Location")).toBe("/katalog?strona=2");
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    },
  );

  it("lets the canonical address through", () => {
    expect(() =>
      redirectToCanonical(new URL("http://druk3d.test/c/lampki?strona=2"), "/c/lampki"),
    ).not.toThrow();
  });
});

describe("redirectBeyondLastPage", () => {
  it("sends a page past the end to the last one and an empty result to the first", () => {
    const url = new URL("http://druk3d.test/katalog?cena-od=900&strona=4");

    expect(
      thrown(() => redirectBeyondLastPage(url, { current_page: 4, last_page: 2 })).headers.get(
        "Location",
      ),
    ).toBe("/katalog?cena-od=900&strona=2");
    expect(
      thrown(() => redirectBeyondLastPage(url, { current_page: 4, last_page: 1 })).headers.get(
        "Location",
      ),
    ).toBe("/katalog?cena-od=900");
    expect(() => redirectBeyondLastPage(url, { current_page: 2, last_page: 2 })).not.toThrow();
  });
});
