import type { Schemas, StoreResource } from "@multitenant/api-client";
import type { StoreTheme } from "@multitenant/ui";

export interface StoreOrganization {
  name: string | null;
  vatId: string | null;
  streetAddress: string | null;
  postalCode: string | null;
  city: string | null;
  countryCode: string | null;
  email: string | null;
  phone: string | null;
  socialLinks: string[];
}

export type SharingImage = Pick<
  Schemas["SharingImageResource"],
  "url" | "width" | "height" | "alt"
>;

export interface StoreSeo {
  titleTemplate: string | null;
  description: string | null;
  image: SharingImage | null;
  indexable: boolean;
  organization: StoreOrganization;
}

export interface Storefront {
  slug: string;
  name: string;
  currency: Schemas["Currency"];
  locale: string;
  logoUrl: string | null;
  theme: StoreTheme;
  isPrimary: boolean;
  url: string | null;
  seo: StoreSeo;
}

export function toStoreTheme(theme: StoreResource["theme"]): StoreTheme {
  return { preset: theme.preset, accent: theme.accent, accentDark: theme.accent_dark };
}

export function toStoreSeo(seo: Schemas["StoreSeoResource"]): StoreSeo {
  const { organization } = seo;

  return {
    titleTemplate: seo.title_template,
    description: seo.meta_description,
    image:
      seo.og_image === null
        ? null
        : {
            url: seo.og_image.url,
            width: seo.og_image.width,
            height: seo.og_image.height,
            alt: seo.og_image.alt,
          },
    indexable: seo.is_indexable,
    organization: {
      name: organization.name,
      vatId: organization.vat_id,
      streetAddress: organization.street_address,
      postalCode: organization.postal_code,
      city: organization.city,
      countryCode: organization.country_code,
      email: organization.email,
      phone: organization.phone,
      socialLinks: organization.social_links,
    },
  };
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
    url: store.url,
    seo: toStoreSeo(store.seo),
  };
}
