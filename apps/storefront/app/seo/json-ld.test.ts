import { describe, expect, it } from "vitest";

import {
  breadcrumbNode,
  collectionNode,
  decimalPrice,
  faqNode,
  jsonLdGraph,
  organizationNode,
  productNode,
  serializeJsonLd,
  websiteNode,
} from "./json-ld";
import { seoStore } from "./test-store";

const product = {
  name: "Lampka Warstwa",
  path: "/p/lampka-warstwa",
  sku: "DR-LMP-01",
  description: "Klosz drukowany spiralnie.",
  images: ["https://cdn.example.com/lampka.jpg"],
  price: { amount: 12900, currency: "PLN" as const },
  availability: "made_to_order" as const,
  leadTimeDays: 4,
  specs: [{ label: "Materiał", value: "PLA" }],
};

describe("serializeJsonLd", () => {
  it("never lets a value close the script element", () => {
    const json = serializeJsonLd({ name: "</script><script>alert(1)</script>", text: "a & b" });

    expect(json).not.toContain("</script");
    expect(json).not.toContain("<");
    expect(json).toContain("\\u003c/script\\u003e");
    expect(json).toContain("a \\u0026 b");
    expect(JSON.parse(json)).toEqual({
      name: "</script><script>alert(1)</script>",
      text: "a & b",
    });
  });

  it("escapes the line separators JavaScript treats as line breaks", () => {
    const json = serializeJsonLd({ text: "a\u2028b\u2029c" });

    expect(json).toBe('{"text":"a\\u2028b\\u2029c"}');
    expect(JSON.parse(json)).toEqual({ text: "a\u2028b\u2029c" });
  });

  it("drops undefined properties", () => {
    expect(serializeJsonLd({ name: "A", logo: undefined })).toBe('{"name":"A"}');
  });
});

describe("decimalPrice", () => {
  it.each([
    [12900, "129.00"],
    [4505, "45.05"],
    [99, "0.99"],
    [0, "0.00"],
  ])("formats %i minor units as %s", (amount, expected) => {
    expect(decimalPrice({ amount, currency: "PLN" })).toBe(expected);
  });
});

describe("organizationNode and websiteNode", () => {
  it("describes the store with its contact data and a search action", () => {
    const store = seoStore({ logoUrl: "https://cdn.example.com/logo.svg" });
    store.seo.organization = {
      ...store.seo.organization,
      name: "Druk 3D sp. z o.o.",
      vatId: "1234563218",
      city: "Kraków",
      countryCode: "PL",
      email: "kontakt@druk3d.pl",
      socialLinks: ["https://instagram.com/druk3d"],
    };

    const graph = jsonLdGraph([organizationNode(store), websiteNode(store, "/szukaj")]);

    expect(graph["@context"]).toBe("https://schema.org");
    expect(JSON.parse(serializeJsonLd(graph))["@graph"]).toEqual([
      {
        "@type": "Organization",
        "@id": "https://druk3d.pl/#organization",
        name: "Druk 3D sp. z o.o.",
        url: "https://druk3d.pl/",
        logo: "https://cdn.example.com/logo.svg",
        email: "kontakt@druk3d.pl",
        vatID: "1234563218",
        address: { "@type": "PostalAddress", addressLocality: "Kraków", addressCountry: "PL" },
        sameAs: ["https://instagram.com/druk3d"],
      },
      {
        "@type": "WebSite",
        "@id": "https://druk3d.pl/#website",
        name: "Druk 3D",
        url: "https://druk3d.pl/",
        inLanguage: "pl",
        publisher: { "@id": "https://druk3d.pl/#organization" },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: "https://druk3d.pl/szukaj?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },
    ]);
  });

  it("uses the store name when no organization data is set", () => {
    const node = organizationNode(seoStore());

    expect(node.name).toBe("Druk 3D");
    expect(node.address).toBeUndefined();
    expect(node.sameAs).toBeUndefined();
  });
});

describe("productNode", () => {
  it("describes the offer with the price, availability and lead time", () => {
    const node = JSON.parse(serializeJsonLd(productNode(seoStore(), product)));

    expect(node).toMatchObject({
      "@type": "Product",
      name: "Lampka Warstwa",
      sku: "DR-LMP-01",
      url: "https://druk3d.pl/p/lampka-warstwa",
      image: ["https://cdn.example.com/lampka.jpg"],
      additionalProperty: [{ "@type": "PropertyValue", name: "Materiał", value: "PLA" }],
      offers: {
        "@type": "Offer",
        url: "https://druk3d.pl/p/lampka-warstwa",
        price: "129.00",
        priceCurrency: "PLN",
        availability: "https://schema.org/PreOrder",
        deliveryLeadTime: { "@type": "QuantitativeValue", value: 4, unitCode: "DAY" },
      },
    });
  });

  it.each([
    ["in_stock", "https://schema.org/InStock"],
    ["out_of_stock", "https://schema.org/OutOfStock"],
  ] as const)("maps %s to %s without a lead time", (availability, url) => {
    const node = productNode(seoStore(), { ...product, availability });

    expect(node.offers).toMatchObject({ availability: url });
    expect(JSON.parse(serializeJsonLd(node)).offers.deliveryLeadTime).toBeUndefined();
  });
});

describe("breadcrumbNode", () => {
  it("numbers the crumbs from one with absolute urls", () => {
    expect(
      breadcrumbNode(seoStore(), [
        { name: "Druk 3D", path: "/" },
        { name: "Lampki", path: "/c/lampki" },
      ]),
    ).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Druk 3D", item: "https://druk3d.pl/" },
        { "@type": "ListItem", position: 2, name: "Lampki", item: "https://druk3d.pl/c/lampki" },
      ],
    });
  });
});

describe("faqNode", () => {
  it("builds an FAQ page and skips an empty list", () => {
    expect(faqNode([])).toBeNull();
    expect(faqNode([{ question: "Czy LED jest w zestawie?", answer: "Tak." }])).toEqual({
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Czy LED jest w zestawie?",
          acceptedAnswer: { "@type": "Answer", text: "Tak." },
        },
      ],
    });
  });
});

describe("collectionNode", () => {
  it("lists the products of the page from their position in the whole listing", () => {
    const node = collectionNode(
      seoStore(),
      { name: "Lampki", path: "/c/lampki", description: null, total: 30, firstPosition: 25 },
      [{ name: "Lampka Księżyc", path: "/p/lampka-ksiezyc" }],
    );

    expect(node).toMatchObject({
      "@type": "CollectionPage",
      url: "https://druk3d.pl/c/lampki",
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: 30,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 25,
            name: "Lampka Księżyc",
            url: "https://druk3d.pl/p/lampka-ksiezyc",
          },
        ],
      },
    });
  });
});
