import type { StoreTheme } from "@multitenant/ui";

export interface SampleStore {
  slug: string;
  name: string;
  domain: string;
  logoUrl: string | null;
  theme: StoreTheme | null;
}

export const sampleStores: SampleStore[] = [
  {
    slug: "main",
    name: "Druk 3D",
    domain: "multitenant.localhost",
    logoUrl: null,
    theme: null,
  },
  {
    slug: "auto",
    name: "AutoGadżety",
    domain: "auto.multitenant.localhost",
    logoUrl: "/styleguide/autogadzety.svg",
    theme: { accent: "#0f5fa8" },
  },
  {
    slug: "toys",
    name: "Zabawki",
    domain: "zabawki.multitenant.localhost",
    logoUrl: null,
    theme: { accent: "#ffc21a" },
  },
  {
    slug: "garden",
    name: "Ogród",
    domain: "ogrod.multitenant.localhost",
    logoUrl: null,
    theme: { accent: "#1f7a4d", accentDark: "#5fd39a" },
  },
];
