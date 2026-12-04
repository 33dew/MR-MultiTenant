import { storePreset, storePresetDetails } from "@multitenant/ui";

type Rgb = readonly [number, number, number];

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function parseHex(value: string): Rgb | null {
  if (!isHexColor(value)) {
    return null;
  }

  const digits = value.length === 4 ? [...value.slice(1)].map((digit) => digit + digit) : null;
  const pairs = digits ?? [value.slice(1, 3), value.slice(3, 5), value.slice(5, 7)];
  const [red = 0, green = 0, blue = 0] = pairs.map((pair) => Number.parseInt(pair, 16));

  return [red, green, blue];
}

function luminance([red, green, blue]: Rgb): number {
  const linear = (channel: number) => {
    const value = channel / 255;

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

export function contrastRatio(first: string, second: string): number | null {
  const a = parseHex(first);
  const b = parseHex(second);

  if (a === null || b === null) {
    return null;
  }

  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

export function storeAccent(theme: { accent: string | null; preset?: string | null }): string {
  return isHexColor(theme.accent)
    ? theme.accent
    : storePresetDetails[storePreset(theme.preset)].accent;
}
