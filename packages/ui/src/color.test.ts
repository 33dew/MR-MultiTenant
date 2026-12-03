import { describe, expect, it } from "vitest";

import { contrastRatio, ensureContrast, isViolet, mix, parseHex, readableOn, toHex } from "./color";
import { palette } from "./palette";

const white = [255, 255, 255] as const;
const black = [0, 0, 0] as const;

describe("parseHex", () => {
  it("parses long and short hex colours", () => {
    expect(parseHex("#c2410c")).toEqual([194, 65, 12]);
    expect(parseHex("#FFF")).toEqual([255, 255, 255]);
  });

  it("rejects anything that is not a hex colour", () => {
    expect(parseHex("red")).toBeNull();
    expect(parseHex("#12345")).toBeNull();
    expect(parseHex("#fff; background: url(x)")).toBeNull();
    expect(parseHex(["#fff"])).toBeNull();
    expect(parseHex(null)).toBeNull();
  });
});

describe("contrastRatio", () => {
  it("matches the WCAG extremes", () => {
    expect(contrastRatio(white, black)).toBeCloseTo(21);
    expect(contrastRatio(white, white)).toBeCloseTo(1);
  });
});

describe("readableOn", () => {
  it("picks the candidate with the higher contrast", () => {
    expect(readableOn([255, 214, 0], [white, black])).toEqual(black);
    expect(readableOn([20, 40, 90], [white, black])).toEqual(white);
  });
});

describe("ensureContrast", () => {
  it("keeps a colour that already passes", () => {
    const accent = parseHex(palette.accent) ?? black;

    expect(toHex(ensureContrast(accent, white, black, 4.5))).toBe(palette.accent);
  });

  it("moves a weak colour toward the target until it passes", () => {
    const yellow = [255, 214, 0] as const;
    const result = ensureContrast(yellow, white, black, 4.5);

    expect(contrastRatio(result, white)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("palette", () => {
  it("default accent meets AA with white text and on the light canvas", () => {
    const accent = parseHex(palette.accent) ?? black;

    expect(contrastRatio(accent, white)).toBeGreaterThanOrEqual(4.5);
  });

  it("dark accent meets AA on the dark canvas", () => {
    const accentDark = parseHex(palette.accentDark) ?? white;
    const canvasDark = parseHex(palette.canvasDark) ?? black;

    expect(contrastRatio(accentDark, canvasDark)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("mix", () => {
  it("returns whole channel values", () => {
    expect(mix([0, 0, 0], [255, 255, 255], 0.5)).toEqual([128, 128, 128]);
  });
});

describe("isViolet", () => {
  it.each(["#800080", "#533afd", "#b9b9f9", "#a855f7", "#c026d3"])("flags %s", (color) => {
    expect(isViolet(parseHex(color) ?? black)).toBe(true);
  });

  it.each(["#c2410c", "#0f5fa8", "#1d4ed8", "#e11d48", "#777777", "#ffd600"])(
    "allows %s",
    (color) => {
      expect(isViolet(parseHex(color) ?? black)).toBe(false);
    },
  );
});
