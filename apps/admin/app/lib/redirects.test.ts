import { describe, expect, it } from "vitest";

import { loginHref, safeNextPath } from "./redirects";

describe("safeNextPath", () => {
  it.each(["/products?status=draft&page=2", "/stores/3", "/"])("keeps %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each([
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\tevil",
    "products",
    "/login",
    "/logout",
    "",
    null,
    undefined,
  ])("falls back to the dashboard for %j", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});

describe("loginHref", () => {
  it("remembers where to come back", () => {
    expect(loginHref(new URL("http://admin.test/products?status=draft"))).toBe(
      "/login?next=%2Fproducts%3Fstatus%3Ddraft",
    );
  });

  it("skips the parameter for the dashboard", () => {
    expect(loginHref(new URL("http://admin.test/"))).toBe("/login");
  });
});
