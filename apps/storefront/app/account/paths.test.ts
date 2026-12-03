import { safeNextPath } from "@multitenant/session";
import { describe, expect, it } from "vitest";

import { loginLinkFor, nextPathOptions, withNext } from "./paths";

describe("loginLinkFor", () => {
  it("brings the shopper back to the page they were on", () => {
    expect(loginLinkFor("/p/lampa", "?wariant=2")).toBe(
      "/logowanie?next=%2Fp%2Flampa%3Fwariant%3D2",
    );
  });

  it("skips the home page and the auth pages", () => {
    expect(loginLinkFor("/", "")).toBe("/logowanie");
    expect(loginLinkFor("/rejestracja", "?next=%2Fkonto")).toBe("/logowanie");
  });
});

describe("withNext", () => {
  it("carries a safe target between login and registration", () => {
    expect(withNext("/rejestracja", "/c/lampy")).toBe("/rejestracja?next=%2Fc%2Flampy");
  });

  it("drops an unsafe target", () => {
    expect(withNext("/rejestracja", "//evil.example")).toBe("/rejestracja");
    expect(withNext("/rejestracja", null)).toBe("/rejestracja");
  });
});

describe("nextPathOptions", () => {
  it("sends the shopper to the account by default", () => {
    expect(safeNextPath("https://evil.example", nextPathOptions)).toBe("/konto");
    expect(safeNextPath("/wyloguj", nextPathOptions)).toBe("/konto");
  });
});
