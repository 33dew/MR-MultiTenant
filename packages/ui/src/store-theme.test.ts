import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrastRatio, mix, parseHex, type Rgb } from "./color";
import { palette } from "./palette";
import { storePresetDetails, storePresets } from "./store-preset";
import {
  type StoreTheme,
  storeThemeAttributes,
  storeThemePreset,
  storeThemeStyle,
} from "./store-theme";

const rgb = (value: string | undefined): Rgb => {
  const parsed = parseHex(value);

  if (parsed === null) {
    throw new Error(`Not a colour: ${value}`);
  }

  return parsed;
};

const modes = [
  {
    prefix: "--brand-accent",
    foreground: "--brand-on-accent",
    bg: palette.bgLight,
    surface: palette.surfaceLight,
  },
  {
    prefix: "--brand-accent-dark",
    foreground: "--brand-on-accent-dark",
    bg: palette.bgDark,
    surface: palette.surfaceDark,
  },
] as const;

const accents = [
  "#c2410c",
  "#777777",
  "#ff7a33",
  "#ffd600",
  "#ffc21a",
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

  it.each(accents)("keeps %s readable as a fill and as text in both modes", (accent) => {
    const style = storeThemeStyle({ accent });

    for (const { prefix, foreground, bg, surface } of modes) {
      const fill = rgb(style[prefix]);
      const text = rgb(style[`${prefix}-text`]);
      const soft = mix(rgb(surface), fill, 0.13);

      expect(contrastRatio(fill, rgb(style[foreground]))).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(text, rgb(bg))).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(text, soft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("puts ink on a light accent and white on a dark one", () => {
    expect(storeThemeStyle({ accent: "#ffc21a" })["--brand-on-accent"]).toBe(palette.ink);
    expect(storeThemeStyle({ accent: "#0f5fa8" })["--brand-on-accent"]).toBe(palette.white);
  });

  it("darkens the text colour of a light accent", () => {
    const text = rgb(storeThemeStyle({ accent: "#ffc21a" })["--brand-accent-text"]);

    expect(contrastRatio(text, rgb(palette.bgLight))).toBeGreaterThanOrEqual(4.5);
    expect(text[0]).toBeLessThan(0xff);
  });

  it("lightens a dark accent for dark mode and gives it a dark foreground", () => {
    const style = storeThemeStyle({ accent: "#0f5fa8" });
    const accentDark = rgb(style["--brand-accent-dark"]);

    expect(contrastRatio(accentDark, rgb(palette.bgDark))).toBeGreaterThanOrEqual(6);
    expect(contrastRatio(rgb(style["--brand-on-accent-dark"]), rgb(palette.black))).toBeLessThan(2);
  });

  it("respects an explicit dark-mode accent", () => {
    const style = storeThemeStyle({ accent: "#0f5fa8", accentDark: "#7cc4ff" });

    expect(style["--brand-accent-dark"]).toBe("#7cc4ff");
  });
});

describe("store presets", () => {
  it("defaults to druk for a missing or unknown preset", () => {
    expect(storeThemePreset(null)).toBe("druk");
    expect(storeThemePreset({})).toBe("druk");
    expect(storeThemePreset({ preset: "neon" })).toBe("druk");
    expect(storeThemePreset({ preset: "Auto" })).toBe("druk");
    expect(storeThemePreset({ preset: 7 } as unknown as StoreTheme)).toBe("druk");
  });

  it("keeps a known preset", () => {
    expect(storeThemePreset({ preset: "auto" })).toBe("auto");
    expect(storeThemePreset({ preset: "zabawki" })).toBe("zabawki");
  });

  it("returns the scope attributes of a store", () => {
    const attributes = storeThemeAttributes({ preset: "zabawki", accent: "#1f7a4d" });

    expect(attributes["data-brand"]).toBe("");
    expect(attributes["data-preset"]).toBe("zabawki");
    expect(attributes.style["--brand-accent"]).toBeDefined();
  });

  it("declares the default accents of every preset in theme.css", () => {
    const css = readFileSync(new URL("./theme.css", import.meta.url), "utf8");
    const block = (preset: string) => {
      const selector =
        preset === "druk"
          ? ":root,\n[data-brand],\n[data-preset] {"
          : `[data-preset="${preset}"] {`;
      const start = css.indexOf(selector);

      return css.slice(start, css.indexOf("}", start));
    };

    for (const preset of storePresets) {
      const { accent, accentDark } = storePresetDetails[preset];

      expect(block(preset)).toContain(`--brand-accent: ${accent};`);
      expect(block(preset)).toContain(`--brand-accent-dark: ${accentDark};`);
    }
  });

  it.each(storePresets)("keeps the default accent of %s readable in both modes", (preset) => {
    const { accent, accentDark } = storePresetDetails[preset];
    const style = storeThemeStyle({ accent, accentDark });

    expect(style["--brand-accent"]).toBe(accent);
    expect(style["--brand-accent-dark"]).toBe(accentDark);
    expect(contrastRatio(rgb(accentDark), rgb(palette.bgDark))).toBeGreaterThanOrEqual(4.5);
  });
});
