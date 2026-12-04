export const storePresets = ["druk", "auto", "zabawki"] as const;

export type StorePreset = (typeof storePresets)[number];

export const DEFAULT_STORE_PRESET: StorePreset = "druk";

export interface StorePresetDetails {
  label: string;
  description: string;
  accent: string;
  accentDark: string;
}

export const storePresetDetails: Record<StorePreset, StorePresetDetails> = {
  druk: {
    label: "Druk 3D",
    description: "Wąskie, ciężkie nagłówki, promienie 2–6 px, rzeczowy warsztat.",
    accent: "#c2410c",
    accentDark: "#f2703a",
  },
  auto: {
    label: "Auto gadżety",
    description: "Szerokie nagłówki wersalikami, ostre narożniki, ciemny nagłówek strony.",
    accent: "#0f5fa8",
    accentDark: "#5fa6ec",
  },
  zabawki: {
    label: "Zabawki",
    description: "Szerokie, bardzo grube nagłówki małymi literami, duże promienie i grube obrysy.",
    accent: "#ffc21a",
    accentDark: "#ffc21a",
  },
};

export function isStorePreset(value: unknown): value is StorePreset {
  return storePresets.some((preset) => preset === value);
}

export function storePreset(value: unknown): StorePreset {
  return isStorePreset(value) ? value : DEFAULT_STORE_PRESET;
}
