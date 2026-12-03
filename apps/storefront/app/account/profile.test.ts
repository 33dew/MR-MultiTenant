import { describe, expect, it } from "vitest";

import { fullName, memberSince } from "./profile";

describe("fullName", () => {
  it("joins the first and last name", () => {
    expect(fullName({ first_name: "Anna", last_name: "Nowak" })).toBe("Anna Nowak");
  });
});

describe("memberSince", () => {
  it("formats the date in the store locale, independent of the server time zone", () => {
    expect(memberSince("2026-03-31T23:30:00Z", "pl")).toBe("31 marca 2026");
    expect(memberSince("2026-03-31T23:30:00Z", "en-GB")).toBe("31 March 2026");
  });

  it("skips a missing or broken date", () => {
    expect(memberSince(null, "pl")).toBeNull();
    expect(memberSince("wczoraj", "pl")).toBeNull();
  });
});
