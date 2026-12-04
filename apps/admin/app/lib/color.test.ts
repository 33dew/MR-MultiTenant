import { describe, expect, it } from "vitest";

import { contrastRatio, isHexColor, storeAccent } from "./color";

describe("contrastRatio", () => {
  it("matches the WCAG ratio for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#fff", "#000")).toBeCloseTo(21, 5);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#c2410c", "#f4f4f2")).toBeCloseTo(
      contrastRatio("#f4f4f2", "#c2410c") ?? 0,
      10,
    );
  });

  it("rejects values that are not hex colours", () => {
    expect(contrastRatio("red", "#ffffff")).toBeNull();
    expect(contrastRatio("#ffffff", "#12345")).toBeNull();
  });
});

describe("isHexColor", () => {
  it("accepts short and long hex", () => {
    expect(isHexColor("#abc")).toBe(true);
    expect(isHexColor("#AABBCC")).toBe(true);
    expect(isHexColor("abc")).toBe(false);
    expect(isHexColor(null)).toBe(false);
  });
});

describe("storeAccent", () => {
  it("prefers the store accent and falls back to the preset colour", () => {
    expect(storeAccent({ accent: "#2f9e44", preset: "auto" })).toBe("#2f9e44");
    expect(storeAccent({ accent: null, preset: "auto" })).toBe("#0f5fa8");
    expect(storeAccent({ accent: "nope", preset: "unknown" })).toBe("#c2410c");
  });
});
