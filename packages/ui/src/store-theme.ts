import type { CSSProperties } from "react";

import { contrastRatio, ensureContrast, isViolet, mix, parseHex, type Rgb, toHex } from "./color";
import { palette } from "./palette";
import { type StorePreset, storePreset } from "./store-preset";

export interface StoreTheme {
  preset?: string | null;
  accent?: string | null;
  accentDark?: string | null;
}

export type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

export interface StoreThemeAttributes {
  "data-brand": "";
  "data-preset": StorePreset;
  style: ThemeStyle;
}

const MIN_TEXT_CONTRAST = 4.5;
const MIN_DARK_ACCENT_CONTRAST = 6;
const SOFT_FILL_AMOUNT = 0.13;
const DARK_FOREGROUND_DEPTH = 0.9;

const rgb = (value: string): Rgb => parseHex(value) ?? [0, 0, 0];

const white = rgb(palette.white);
const black = rgb(palette.black);
const ink = rgb(palette.ink);

interface Mode {
  bg: Rgb;
  surface: Rgb;
  darkForeground: (fill: Rgb) => Rgb;
  textToward: Rgb;
}

const light: Mode = {
  bg: rgb(palette.bgLight),
  surface: rgb(palette.surfaceLight),
  darkForeground: () => ink,
  textToward: black,
};

const dark: Mode = {
  bg: rgb(palette.bgDark),
  surface: rgb(palette.surfaceDark),
  darkForeground: (fill) => mix(fill, black, DARK_FOREGROUND_DEPTH),
  textToward: white,
};

interface AccentScale {
  fill: Rgb;
  foreground: Rgb;
  text: Rgb;
}

function readableText(fill: Rgb, mode: Mode): Rgb {
  const backgrounds = [mode.bg, mix(mode.surface, fill, SOFT_FILL_AMOUNT)];

  for (let step = 0; step <= 20; step++) {
    const candidate = mix(fill, mode.textToward, step / 20);

    if (
      backgrounds.every((background) => contrastRatio(candidate, background) >= MIN_TEXT_CONTRAST)
    ) {
      return candidate;
    }
  }

  return mode.textToward;
}

function accentScale(accent: Rgb, mode: Mode): AccentScale {
  const darkForeground = mode.darkForeground(accent);
  const foreground =
    contrastRatio(accent, white) >= contrastRatio(accent, darkForeground) ? white : darkForeground;
  const away = foreground === white ? black : white;
  const fill = ensureContrast(accent, foreground, away, MIN_TEXT_CONTRAST);

  return { fill, foreground, text: readableText(fill, mode) };
}

function variables(prefix: string, scale: AccentScale): Record<`--${string}`, string> {
  return {
    [`--${prefix}`]: toHex(scale.fill),
    [`--${prefix}-text`]: toHex(scale.text),
  };
}

export function storeThemeStyle(theme: StoreTheme | null | undefined): ThemeStyle {
  const accent = parseHex(theme?.accent);

  if (accent === null || isViolet(accent)) {
    return {};
  }

  const explicitDark = parseHex(theme?.accentDark);
  const accentDark =
    explicitDark !== null && !isViolet(explicitDark)
      ? explicitDark
      : ensureContrast(accent, dark.bg, white, MIN_DARK_ACCENT_CONTRAST);
  const lightScale = accentScale(accent, light);
  const darkScale = accentScale(accentDark, dark);

  return {
    ...variables("brand-accent", lightScale),
    "--brand-on-accent": toHex(lightScale.foreground),
    ...variables("brand-accent-dark", darkScale),
    "--brand-on-accent-dark": toHex(darkScale.foreground),
  };
}

export function storeThemePreset(theme: StoreTheme | null | undefined): StorePreset {
  return storePreset(theme?.preset);
}

export function storeThemeAttributes(theme: StoreTheme | null | undefined): StoreThemeAttributes {
  return {
    "data-brand": "",
    "data-preset": storeThemePreset(theme),
    style: storeThemeStyle(theme),
  };
}
