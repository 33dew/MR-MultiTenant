import type { StoreResource } from "@multitenant/api-client";
import { storeThemeStyle } from "@multitenant/ui";
import { describe, expect, it } from "vitest";

import { toStorefront, toStoreTheme } from "./storefront";

const resource: StoreResource = {
  id: 2,
  slug: "auto-gadzety",
  name: "Auto gadżety",
  currency: "PLN",
  locale: "pl",
  theme: { accent: "#1f6feb", accent_dark: "#58a6ff", preset: "auto" },
  logo_url: "https://cdn.example.com/stores/auto.svg",
  is_primary: false,
  url: "https://auto.example.com",
  seo: {
    title_template: "{title} | {store}",
    meta_description: "Gadżety do auta z druku 3D.",
    og_image: null,
    is_indexable: true,
    organization: {
      name: "Auto gadżety sp. z o.o.",
      vat_id: "1234563218",
      street_address: null,
      postal_code: null,
      city: "Kraków",
      country_code: "PL",
      email: null,
      phone: null,
      social_links: ["https://instagram.com/auto"],
    },
  },
};

describe("toStoreTheme", () => {
  it("maps the snake_case API theme onto StoreTheme", () => {
    expect(toStoreTheme({ accent: "#1f6feb", accent_dark: "#58a6ff", preset: "auto" })).toEqual({
      preset: "auto",
      accent: "#1f6feb",
      accentDark: "#58a6ff",
    });
  });

  it("keeps missing colours empty so the default palette applies", () => {
    const theme = toStoreTheme({ accent: null, accent_dark: null, preset: "druk" });

    expect(theme).toEqual({ preset: "druk", accent: null, accentDark: null });
    expect(storeThemeStyle(theme)).toEqual({});
  });

  it("passes the dark accent through to the dark-mode tokens", () => {
    const style = storeThemeStyle(
      toStoreTheme({ accent: "#1f6feb", accent_dark: "#58a6ff", preset: "auto" }),
    );

    expect(style["--brand-accent"]).toBe("#1f6feb");
    expect(style["--brand-accent-dark"]).toBe("#58a6ff");
  });
});

describe("toStorefront", () => {
  it("keeps what the storefront renders and leaves out internal ids", () => {
    expect(toStorefront(resource)).toEqual({
      slug: "auto-gadzety",
      name: "Auto gadżety",
      currency: "PLN",
      locale: "pl",
      logoUrl: "https://cdn.example.com/stores/auto.svg",
      theme: { preset: "auto", accent: "#1f6feb", accentDark: "#58a6ff" },
      isPrimary: false,
      url: "https://auto.example.com",
      seo: {
        titleTemplate: "{title} | {store}",
        description: "Gadżety do auta z druku 3D.",
        image: null,
        indexable: true,
        organization: {
          name: "Auto gadżety sp. z o.o.",
          vatId: "1234563218",
          streetAddress: null,
          postalCode: null,
          city: "Kraków",
          countryCode: "PL",
          email: null,
          phone: null,
          socialLinks: ["https://instagram.com/auto"],
        },
      },
    });
  });

  it("keeps the sharing image without its library id", () => {
    const store = toStorefront({
      ...resource,
      seo: {
        ...resource.seo,
        og_image: { id: 7, url: "/storage/og.webp", width: 1600, height: 840, alt: "Auto" },
      },
    });

    expect(store.seo.image).toEqual({
      url: "/storage/og.webp",
      width: 1600,
      height: 840,
      alt: "Auto",
    });
  });
});
