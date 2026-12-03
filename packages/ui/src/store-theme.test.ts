import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrastRatio, mix, parseHex, type Rgb } from "./color";
import { palette } from "./palette";
import { type StoreTheme, storeThemeStyle } from "./store-theme";

const rgb = (value: string | undefined): Rgb => {
  const parsed = parseHex(value);

  if (parsed === null) {
    throw new Error(`Not a colour: ${value}`);
  }

  return parsed;
};

const modes = [
  { prefix: "--brand-accent", canvas: rgb(palette.canvasLight) },
  { prefix: "--brand-accent-dark", canvas: rgb(palette.canvasDark) },
] as const;

const accents = [
  "#c2410c",
  "#777777",
  "#ff7a33",
  "#ffd600",
  "#0f5fa8",
  "#00889a",
  "#1f7a4d",
  "#e11d48",
];

describe("storeThemeStyle", () => {
  it("returns no overrides without a valid accent", () => {
    expect(storeThemeStyle(null)).toEqual({});
    expect(storeThemeStyle({})).toEqual({});
    expect(storeThemeStyle({ accent: "red; color: blue" })).toEqual({});
  });

  it("ignores malformed theme data", () => {
    const malformed = [
      { accent: ["#fff"] },
      { accent: { toString: null } },
      { accent: 42 },
    ] as unknown as StoreTheme[];

    for (const theme of malformed) {
      expect(storeThemeStyle(theme)).toEqual({});
    }

    expect(storeThemeStyle("#fff" as unknown as StoreTheme)).toEqual({});
  });

  it("rejects violet and lavender accents", () => {
    expect(storeThemeStyle({ accent: "#800080" })).toEqual({});
    expect(storeThemeStyle({ accent: "#533afd" })).toEqual({});
    expect(storeThemeStyle({ accent: "#b9b9f9" })).toEqual({});
  });

  it("drops a violet dark accent and derives one instead", () => {
    const style = storeThemeStyle({ accent: "#0f5fa8", accentDark: "#c4b5fd" });

    expect(style["--brand-accent-dark"]).not.toBe("#c4b5fd");
  });

  it.each(accents)("keeps every state of %s readable in both modes", (accent) => {
    const style = storeThemeStyle({ accent });

    for (const { prefix, canvas } of modes) {
      const foreground = rgb(style[`${prefix}-foreground`]);

      for (const state of ["", "-hover", "-press"]) {
        const fill = rgb(style[`${prefix}${state}`]);
        expect(contrastRatio(fill, foreground)).toBeGreaterThanOrEqual(4.5);
      }

      const text = rgb(style[`${prefix}-text`]);
      const soft = mix(canvas, rgb(style[prefix]), 0.12);
      expect(contrastRatio(text, canvas)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(text, soft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses navy text on a light accent and white text on a dark one", () => {
    expect(storeThemeStyle({ accent: "#ffd600" })["--brand-accent-foreground"]).toBe(palette.ink);
    expect(storeThemeStyle({ accent: "#0f5fa8" })["--brand-accent-foreground"]).toBe(palette.white);
  });

  it("lightens a dark accent for dark mode", () => {
    const style = storeThemeStyle({ accent: "#0f5fa8" });
    const accentDark = rgb(style["--brand-accent-dark"]);

    expect(contrastRatio(accentDark, rgb(palette.canvasDark))).toBeGreaterThanOrEqual(6);
  });

  it("respects an explicit dark-mode accent", () => {
    const style = storeThemeStyle({ accent: "#0f5fa8", accentDark: "#7cc4ff" });

    expect(style["--brand-accent-dark"]).toBe("#7cc4ff");
    expect(style["--brand-accent-dark-foreground"]).toBe(palette.ink);
  });

  it("matches the defaults declared in theme.css", () => {
    const css = readFileSync(new URL("./theme.css", import.meta.url), "utf8");
    const style = storeThemeStyle({ accent: palette.accent, accentDark: palette.accentDark });

    for (const [name, value] of Object.entries(style)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });
});
