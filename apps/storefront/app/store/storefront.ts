import type { Schemas, StoreResource } from "@multitenant/api-client";
import type { StoreTheme } from "@multitenant/ui";

export interface Storefront {
  slug: string;
  name: string;
  currency: Schemas["Currency"];
  locale: string;
  logoUrl: string | null;
  theme: StoreTheme;
  isPrimary: boolean;
}

export function toStoreTheme(theme: StoreResource["theme"]): StoreTheme {
  return { preset: theme.preset, accent: theme.accent, accentDark: theme.accent_dark };
}

export function toStorefront(store: StoreResource): Storefront {
  return {
    slug: store.slug,
    name: store.name,
    currency: store.currency,
    locale: store.locale,
    logoUrl: store.logo_url,
    theme: toStoreTheme(store.theme),
    isPrimary: store.is_primary,
  };
}
