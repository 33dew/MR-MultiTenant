import type { StoreTheme } from "@multitenant/ui";

export interface SampleStore {
  slug: string;
  name: string;
  domain: string;
  theme: StoreTheme;
}

export const sampleStores: SampleStore[] = [
  {
    slug: "druk",
    name: "Druk 3D",
    domain: "multitenant.localhost",
    theme: { preset: "druk", accent: null },
  },
  {
    slug: "auto",
    name: "Auto gadżety",
    domain: "auto.multitenant.localhost",
    theme: { preset: "auto", accent: "#0f5fa8" },
  },
  {
    slug: "zabawki",
    name: "Zabawki",
    domain: "zabawki.multitenant.localhost",
    theme: { preset: "zabawki", accent: "#ffc21a" },
  },
  {
    slug: "ogrod",
    name: "Ogród",
    domain: "ogrod.multitenant.localhost",
    theme: { preset: "druk", accent: "#1f7a4d", accentDark: "#5fd39a" },
  },
];
