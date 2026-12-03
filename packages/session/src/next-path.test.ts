import { describe, expect, it } from "vitest";

import { loginHref, requestedNextPath, safeNextPath } from "./next-path";

const blocked = ["/login", "/logout"];

describe("safeNextPath", () => {
  it.each(["/products?status=draft&page=2", "/stores/3", "/", "/loginy"])("keeps %s", (path) => {
    expect(safeNextPath(path, { blocked })).toBe(path);
  });

  it.each([
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\tevil",
    "/\u007fevil",
    "products",
    "/login",
    "/login?next=%2F",
    "/logout/now",
    "",
    null,
    undefined,
  ])("falls back for %j", (value) => {
    expect(safeNextPath(value, { blocked })).toBe("/");
  });

  it.each(["/LOGIN", "/login/", "/sklep/../login", "/%6Cogin", "/./logout"])(
    "blocks the variant %s of an auth page",
    (path) => {
      expect(safeNextPath(path, { blocked })).toBe("/");
    },
  );

  it("normalises the path and encodes it for the Location header", () => {
    expect(safeNextPath("/szukaj?q=ż", { blocked })).toBe("/szukaj?q=%C5%BC");
    expect(safeNextPath("/p/../c/lampy", { blocked })).toBe("/c/lampy");
  });

  it("uses the given fallback", () => {
    expect(safeNextPath("https://evil.example", { fallback: "/konto" })).toBe("/konto");
  });
});

describe("requestedNextPath", () => {
  const url = new URL("http://shop.test/login?next=%2Fproducts");

  it("prefers the submitted field", () => {
    const form = new FormData();
    form.set("next", "/stores");

    expect(requestedNextPath(form, url)).toBe("/stores");
  });

  it("falls back to the query string when the field is missing or empty", () => {
    const form = new FormData();

    expect(requestedNextPath(form, url)).toBe("/products");

    form.set("next", "");
    expect(requestedNextPath(form, url)).toBe("/products");
  });

  it("checks the query string as strictly as the field", () => {
    expect(
      requestedNextPath(new FormData(), new URL("http://shop.test/login?next=%2F%2Fevil")),
    ).toBe("/");
  });
});

describe("loginHref", () => {
  it("remembers where to come back", () => {
    expect(loginHref(new URL("http://admin.test/products?status=draft"), "/login")).toBe(
      "/login?next=%2Fproducts%3Fstatus%3Ddraft",
    );
  });

  it("skips the parameter for the home page", () => {
    expect(loginHref(new URL("http://admin.test/"), "/login")).toBe("/login");
  });
});
