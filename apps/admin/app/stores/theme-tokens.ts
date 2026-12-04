import { palette, type StorePreset, storePresetDetails, storeThemeStyle } from "@multitenant/ui";

import { contrastRatio, isHexColor } from "~/lib/color";

export const MIN_CONTRAST = 4.5;

export interface ThemeTokens {
  input: string;
  rejected: boolean;
  accent: string;
  onAccent: string;
  accentText: string;
  darkAccent: string;
  onAccentContrast: number;
  whiteContrast: number;
  accentTextContrast: number;
}

export function themeTokens(accent: string, accentDark: string, preset: StorePreset): ThemeTokens {
  const fallback = storePresetDetails[preset].accent;
  const requested = accent === "" ? fallback : accent;
  const requestedStyle = storeThemeStyle({
    accent: requested,
    accentDark: accentDark === "" ? null : accentDark,
  });
  const rejected = requestedStyle["--brand-accent"] === undefined;
  const style = rejected ? storeThemeStyle({ accent: fallback }) : requestedStyle;
  const value = (name: `--${string}`, otherwise: string) => {
    const token = style[name];

    return isHexColor(token) ? token : otherwise;
  };
  const fill = value("--brand-accent", fallback);
  const onAccent = value("--brand-on-accent", palette.white);
  const accentText = value("--brand-accent-text", fill);

  return {
    input: rejected ? fallback : requested,
    rejected: accent !== "" && rejected,
    accent: fill,
    onAccent,
    accentText,
    darkAccent: value("--brand-accent-dark", fill),
    onAccentContrast: contrastRatio(onAccent, fill) ?? 1,
    whiteContrast: contrastRatio(palette.white, fill) ?? 1,
    accentTextContrast: contrastRatio(accentText, palette.bgLight) ?? 1,
  };
}

export function formatRatio(ratio: number): string {
  return `${new Intl.NumberFormat("pl", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ratio)}:1`;
}
