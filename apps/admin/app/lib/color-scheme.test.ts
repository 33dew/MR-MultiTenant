import { describe, expect, it } from "vitest";

import { colorSchemeAttribute, parseColorScheme } from "./color-scheme";

describe("parseColorScheme", () => {
  it("keeps a known scheme", () => {
    expect(parseColorScheme("dark")).toBe("dark");
    expect(parseColorScheme("light")).toBe("light");
  });

  it("falls back to the system scheme", () => {
    expect(parseColorScheme("sepia")).toBe("system");
    expect(parseColorScheme(null)).toBe("system");
    expect(parseColorScheme(1)).toBe("system");
  });
});

describe("colorSchemeAttribute", () => {
  it("forces a mode only when the user picked one", () => {
    expect(colorSchemeAttribute("system")).toBeUndefined();
    expect(colorSchemeAttribute("dark")).toBe("dark");
  });
});
