import { describe, expect, it } from "vitest";

import { formatRatio, MIN_CONTRAST, themeTokens } from "./theme-tokens";

describe("themeTokens", () => {
  it("uses the preset colour when the accent is empty", () => {
    const tokens = themeTokens("", "", "auto");

    expect(tokens.input).toBe("#0f5fa8");
    expect(tokens.rejected).toBe(false);
    expect(tokens.onAccent).toBe("#ffffff");
  });

  it("gives a light accent dark text that reaches the minimum contrast", () => {
    const tokens = themeTokens("#ffc21a", "", "zabawki");

    expect(tokens.whiteContrast).toBeLessThan(MIN_CONTRAST);
    expect(tokens.onAccent).not.toBe("#ffffff");
    expect(tokens.onAccentContrast).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(tokens.accentTextContrast).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it("rejects violet and falls back to the preset colour", () => {
    const tokens = themeTokens("#7c3aed", "", "druk");

    expect(tokens.rejected).toBe(true);
    expect(tokens.input).toBe("#c2410c");
  });
});

describe("formatRatio", () => {
  it("prints one decimal with a Polish comma", () => {
    expect(formatRatio(4.4567)).toBe("4,5:1");
    expect(formatRatio(21)).toBe("21,0:1");
  });
});
