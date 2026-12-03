export type Rgb = readonly [number, number, number];

const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_PATTERN.test(value);
}

export function parseHex(value: unknown): Rgb | null {
  if (!isHexColor(value)) {
    return null;
  }

  const digits = value.slice(1);
  const full =
    digits.length === 3
      ? digits
          .split("")
          .map((digit) => digit + digit)
          .join("")
      : digits;
  const channel = (offset: number) => Number.parseInt(full.slice(offset, offset + 2), 16);

  return [channel(0), channel(2), channel(4)];
}

export function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((channel) =>
      Math.round(Math.min(255, Math.max(0, channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  const channel = (index: 0 | 1 | 2) =>
    Math.round(from[index] + (to[index] - from[index]) * amount);

  return [channel(0), channel(1), channel(2)];
}

function linearize(channel: number): number {
  const value = channel / 255;

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * linearize(rgb[0]) + 0.7152 * linearize(rgb[1]) + 0.0722 * linearize(rgb[2]);
}

export function contrastRatio(first: Rgb, second: Rgb): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);

  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function readableOn(background: Rgb, candidates: readonly Rgb[]): Rgb {
  let best = candidates[0] ?? background;

  for (const candidate of candidates) {
    if (contrastRatio(background, candidate) > contrastRatio(background, best)) {
      best = candidate;
    }
  }

  return best;
}

export function ensureContrast(color: Rgb, background: Rgb, toward: Rgb, minimum: number): Rgb {
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(color, toward, step / 20);

    if (contrastRatio(candidate, background) >= minimum) {
      return candidate;
    }
  }

  return toward;
}

export function hue(rgb: Rgb): { hue: number; saturation: number } {
  const [r, g, b] = rgb.map((channel) => channel / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) {
    return { hue: 0, saturation: 0 };
  }

  const lightness = (max + min) / 2;
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  const sector =
    max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;

  return { hue: sector * 60, saturation };
}

export function isViolet(rgb: Rgb): boolean {
  const { hue: degrees, saturation } = hue(rgb);

  return saturation > 0.12 && degrees >= 236 && degrees <= 320;
}
