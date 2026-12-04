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
    });
  });
});
