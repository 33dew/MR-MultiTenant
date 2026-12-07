import type { SeoStore } from "./meta";

export function seoStore(overrides: Partial<SeoStore> = {}): SeoStore {
  return {
    name: "Druk 3D",
    url: "https://druk3d.pl",
    locale: "pl",
    logoUrl: null,
    seo: {
      titleTemplate: null,
      description: "Wydruki 3D z magazynu i na zamówienie.",
      image: null,
      indexable: true,
      organization: {
        name: null,
        vatId: null,
        streetAddress: null,
        postalCode: null,
        city: null,
        countryCode: null,
        email: null,
        phone: null,
        socialLinks: [],
      },
    },
    ...overrides,
  };
}
