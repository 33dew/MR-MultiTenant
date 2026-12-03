import type { CSSProperties } from "react";

import { ensureContrast, isViolet, mix, parseHex, type Rgb, readableOn, toHex } from "./color";
import { palette } from "./palette";

export interface StoreTheme {
  accent?: string | null;
  accentDark?: string | null;
}

export type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

const MIN_TEXT_CONTRAST = 4.5;
const MIN_SOFT_TEXT_CONTRAST = 4.7;
const MIN_DARK_ACCENT_CONTRAST = 6;
const SOFT_FILL_AMOUNT = 0.12;

const rgb = (value: string): Rgb => parseHex(value) ?? [0, 0, 0];

const white = rgb(palette.white);
const black = rgb(palette.black);
const ink = rgb(palette.ink);
const canvasLight = rgb(palette.canvasLight);
const canvasDark = rgb(palette.canvasDark);

interface AccentScale {
  fill: Rgb;
  foreground: Rgb;
  hover: Rgb;
  press: Rgb;
  text: Rgb;
}

function accentScale(accent: Rgb, canvas: Rgb, textToward: Rgb): AccentScale {
  const foreground = readableOn(accent, [white, ink]);
  const away = foreground === white ? black : white;
  const fill = ensureContrast(accent, foreground, away, MIN_TEXT_CONTRAST);
  const soft = mix(canvas, fill, SOFT_FILL_AMOUNT);

  return {
    fill,
    foreground,
    hover: mix(fill, away, 0.12),
    press: mix(fill, away, 0.24),
    text: ensureContrast(fill, soft, textToward, MIN_SOFT_TEXT_CONTRAST),
  };
}

function variables(prefix: string, scale: AccentScale): Record<`--${string}`, string> {
  return {
    [`--${prefix}`]: toHex(scale.fill),
    [`--${prefix}-foreground`]: toHex(scale.foreground),
    [`--${prefix}-hover`]: toHex(scale.hover),
    [`--${prefix}-press`]: toHex(scale.press),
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
      : ensureContrast(accent, canvasDark, white, MIN_DARK_ACCENT_CONTRAST);

  return {
    ...variables("brand-accent", accentScale(accent, canvasLight, black)),
    ...variables("brand-accent-dark", accentScale(accentDark, canvasDark, white)),
  };
}
