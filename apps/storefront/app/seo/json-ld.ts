import type { Schemas } from "@multitenant/api-client";

import type { SeoStore } from "./meta";

export type JsonLdValue = string | number | boolean | null | JsonLdObject | JsonLdValue[];
export interface JsonLdObject {
  [key: string]: JsonLdValue | undefined;
}

export interface Crumb {
  name: string;
  path: string;
}

type Money = Schemas["MoneyResource"];
type Availability = Schemas["ProductAvailability"];

const SCHEMA = "https://schema.org";

const availabilityUrls: Record<Availability, string> = {
  in_stock: `${SCHEMA}/InStock`,
  made_to_order: `${SCHEMA}/PreOrder`,
  out_of_stock: `${SCHEMA}/OutOfStock`,
};

const unsafeCharacters: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(
    /[<>&\u2028\u2029]/g,
    (character) => unsafeCharacters[character] ?? character,
  );
}

export function jsonLdGraph(nodes: ReadonlyArray<JsonLdObject | null>): JsonLdObject {
  return { "@context": SCHEMA, "@graph": nodes.filter((node) => node !== null) };
}

export function decimalPrice(money: Money): string {
  const sign = money.amount < 0 ? "-" : "";
  const amount = Math.abs(money.amount);

  return `${sign}${Math.trunc(amount / 100)}.${String(amount % 100).padStart(2, "0")}`;
}

function originOf(store: SeoStore): string {
  return (store.url ?? "").replace(/\/+$/, "");
}

function url(store: SeoStore, path: string): string {
  return `${originOf(store)}${path}`;
}

function organizationId(store: SeoStore): string {
  return url(store, "/#organization");
}

function filled(value: string | null | undefined): string | undefined {
  return value === null || value === undefined || value.trim() === "" ? undefined : value;
}

export function organizationNode(store: SeoStore): JsonLdObject {
  const { organization } = store.seo;
  const hasAddress = [organization.streetAddress, organization.postalCode, organization.city].some(
    (part) => filled(part) !== undefined,
  );

  return {
    "@type": "Organization",
    "@id": organizationId(store),
    name: filled(organization.name) ?? store.name,
    url: url(store, "/"),
    logo: filled(store.logoUrl),
    email: filled(organization.email),
    telephone: filled(organization.phone),
    vatID: filled(organization.vatId),
    address: hasAddress
      ? {
          "@type": "PostalAddress",
          streetAddress: filled(organization.streetAddress),
          postalCode: filled(organization.postalCode),
          addressLocality: filled(organization.city),
          addressCountry: filled(organization.countryCode),
        }
      : undefined,
    sameAs: organization.socialLinks.length > 0 ? organization.socialLinks : undefined,
  };
}

export function websiteNode(store: SeoStore, searchPath: string): JsonLdObject {
  return {
    "@type": "WebSite",
    "@id": url(store, "/#website"),
    name: store.name,
    url: url(store, "/"),
    inLanguage: store.locale,
    publisher: { "@id": organizationId(store) },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: url(store, `${searchPath}?q={search_term_string}`),
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbNode(store: SeoStore, crumbs: readonly Crumb[]): JsonLdObject {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: url(store, crumb.path),
    })),
  };
}

export interface ProductFacts {
  name: string;
  path: string;
  sku: string;
  description: string | null;
  images: string[];
  price: Money;
  availability: Availability;
  leadTimeDays: number | null;
  specs: ReadonlyArray<{ label: string; value: string }>;
}

export function productNode(store: SeoStore, product: ProductFacts): JsonLdObject {
  const productUrl = url(store, product.path);

  return {
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    sku: product.sku,
    description: filled(product.description),
    image: product.images.length > 0 ? product.images : undefined,
    url: productUrl,
    brand: { "@type": "Brand", name: filled(store.seo.organization.name) ?? store.name },
    additionalProperty:
      product.specs.length > 0
        ? product.specs.map((spec) => ({
            "@type": "PropertyValue",
            name: spec.label,
            value: spec.value,
          }))
        : undefined,
    offers: {
      "@type": "Offer",
      url: productUrl,
      price: decimalPrice(product.price),
      priceCurrency: product.price.currency,
      availability: availabilityUrls[product.availability],
      itemCondition: `${SCHEMA}/NewCondition`,
      seller: { "@id": organizationId(store) },
      deliveryLeadTime:
        product.availability === "made_to_order" && product.leadTimeDays !== null
          ? { "@type": "QuantitativeValue", value: product.leadTimeDays, unitCode: "DAY" }
          : undefined,
    },
  };
}

export function faqNode(
  questions: ReadonlyArray<{ question: string; answer: string }>,
): JsonLdObject | null {
  if (questions.length === 0) {
    return null;
  }

  return {
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export interface ListedProduct {
  name: string;
  path: string;
}

export function collectionNode(
  store: SeoStore,
  page: {
    name: string;
    path: string;
    description: string | null;
    total: number;
    firstPosition?: number;
  },
  products: readonly ListedProduct[],
): JsonLdObject {
  return {
    "@type": "CollectionPage",
    "@id": url(store, page.path),
    name: page.name,
    url: url(store, page.path),
    description: filled(page.description),
    isPartOf: { "@id": url(store, "/#website") },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.total,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: (page.firstPosition ?? 1) + index,
        name: product.name,
        url: url(store, product.path),
      })),
    },
  };
}
