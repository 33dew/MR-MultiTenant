export const colorSchemes = ["system", "light", "dark"] as const;

export type ColorScheme = (typeof colorSchemes)[number];

export const colorSchemeLabels: Record<ColorScheme, string> = {
  system: "Systemowy",
  light: "Jasny",
  dark: "Ciemny",
};

export function parseColorScheme(value: unknown): ColorScheme {
  return colorSchemes.find((scheme) => scheme === value) ?? "system";
}

export function colorSchemeAttribute(scheme: ColorScheme): "light" | "dark" | undefined {
  return scheme === "system" ? undefined : scheme;
}
