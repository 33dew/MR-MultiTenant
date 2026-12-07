import { describe, expect, it } from "vitest";

import {
  buildLlms,
  buildRobots,
  buildSitemapIndex,
  buildUrlset,
  type CatalogueMap,
  escapeXml,
  isSiteFile,
  linesWithinBudget,
  type MappedProduct,
  pageEntries,
  parseSitemapFile,
  productEntries,
  productLine,
  type SiteContent,
  sitemapPlan,
  siteOrigin,
} from "./site-files";
import { seoStore } from "./test-store";

const map: CatalogueMap = {
  categories: [
    {
      slug: "lampki",
      name: "Lampki",
      parent_slug: null,
      description: "Lampki nocne & klosze.",
      updated_at: "2026-11-02T10:00:00+00:00",
    },
    {
      slug: "nocne",
      name: "Nocne",
      parent_slug: "lampki",
      description: null,
      updated_at: "2026-11-01T10:00:00+00:00",
    },
  ],
  products: { total: 2, made_to_order: 1, per_page: 5000, last_page: 1 },
  updated_at: "2026-11-20T08:30:00+00:00",
};

const products: MappedProduct[] = [
  {
    slug: "lampka-warstwa",
    name: "Lampka [Warstwa]",
    summary: "Klosz drukowany spiralnie.",
    price: { amount: 12900, currency: "PLN" },
    availability: "made_to_order",
    lead_time_days: 4,
    updated_at: "2026-11-20T08:30:00+00:00",
  },
  {
    slug: "podstawka",
    name: "Podstawka",
    summary: null,
    price: { amount: 1900, currency: "PLN" },
    availability: "in_stock",
    lead_time_days: null,
    updated_at: "2026-10-01T08:30:00+00:00",
  },
];

const content: SiteContent = {
  catalogue: map,
  legal: [
    { type: "privacy", title: "Polityka prywatności", effective_from: "2026-10-15" },
    { type: "terms", title: "Regulamin [sklepu]", effective_from: "2026-11-01" },
  ],
};

const origin = "https://druk3d.pl";

function locations(xml: string): Array<string | undefined> {
  return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
}

describe("isSiteFile", () => {
  it("recognises the files crawlers fetch without a session", () => {
    for (const path of ["/robots.txt", "/sitemap.xml", "/sitemaps/products-2.xml", "/llms.txt"]) {
      expect(isSiteFile(path)).toBe(true);
    }

    for (const path of ["/", "/katalog", "/sitemaps", "/llms-full.txt.bak"]) {
      expect(isSiteFile(path)).toBe(false);
    }
  });
});

describe("siteOrigin", () => {
  it("prefers the primary domain of the store", () => {
    expect(siteOrigin({ url: "https://druk3d.pl/" }, new URL("http://other.test/x"))).toBe(
      "https://druk3d.pl",
    );
    expect(siteOrigin({ url: null }, new URL("http://other.test/x"))).toBe("http://other.test");
  });
});

describe("buildUrlset", () => {
  const xml = buildUrlset(origin, [...pageEntries(content), ...productEntries(products)]);

  it("lists the home page, catalogue, categories, policies and products with lastmod", () => {
    expect(locations(xml)).toEqual([
      "https://druk3d.pl/",
      "https://druk3d.pl/katalog",
      "https://druk3d.pl/c/lampki",
      "https://druk3d.pl/c/nocne",
      "https://druk3d.pl/polityka-prywatnosci",
      "https://druk3d.pl/regulamin",
      "https://druk3d.pl/p/lampka-warstwa",
      "https://druk3d.pl/p/podstawka",
    ]);
    expect(xml).toContain(
      "<loc>https://druk3d.pl/</loc>\n    <lastmod>2026-11-20T08:30:00+00:00</lastmod>",
    );
    expect(xml).toContain(
      "<loc>https://druk3d.pl/regulamin</loc>\n    <lastmod>2026-11-01</lastmod>",
    );
  });

  it("is a urlset document", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);
  });

  it("escapes characters XML reserves", () => {
    expect(escapeXml(`a&b<c>"d'`)).toBe("a&amp;b&lt;c&gt;&quot;d&apos;");
  });

  it("leaves out lastmod of an empty store", () => {
    const empty = buildUrlset(
      origin,
      pageEntries({ catalogue: { ...map, categories: [], updated_at: null }, legal: [] }),
    );

    expect(empty.match(/<url>/g)).toHaveLength(2);
    expect(empty).not.toContain("<lastmod>");
  });
});

describe("sitemapPlan", () => {
  it("keeps one sitemap while every address fits the limit", () => {
    expect(sitemapPlan(content, 8)).toEqual({ kind: "single" });
  });

  it("splits a larger catalogue into an index of files", () => {
    const large: SiteContent = {
      ...content,
      catalogue: { ...map, products: { total: 5, made_to_order: 0, per_page: 2, last_page: 3 } },
    };
    const plan = sitemapPlan(large, 10);

    expect(plan).toEqual({
      kind: "index",
      files: [
        "/sitemaps/pages.xml",
        "/sitemaps/products-1.xml",
        "/sitemaps/products-2.xml",
        "/sitemaps/products-3.xml",
      ],
    });

    const index = buildSitemapIndex(
      origin,
      plan.kind === "index" ? plan.files : [],
      "2026-11-20T08:30:00+00:00",
    );

    expect(index).toContain("<sitemapindex xmlns=");
    expect(index).toContain(
      "<sitemap>\n    <loc>https://druk3d.pl/sitemaps/products-3.xml</loc>\n    <lastmod>2026-11-20T08:30:00+00:00</lastmod>\n  </sitemap>",
    );
    expect(index.trimEnd().endsWith("</sitemapindex>")).toBe(true);
  });

  it("reads only the files it can serve", () => {
    expect(parseSitemapFile("pages.xml")).toEqual({ kind: "pages" });
    expect(parseSitemapFile("products-12.xml")).toEqual({ kind: "products", page: 12 });

    for (const name of ["products-0.xml", "products-01.xml", "products-1.xml.gz", "other.xml"]) {
      expect(parseSitemapFile(name)).toBeNull();
    }
  });
});

describe("buildRobots", () => {
  it("blocks private pages and points at the sitemap", () => {
    expect(buildRobots(origin, true)).toBe(
      [
        "User-agent: *",
        "Disallow: /koszyk",
        "Disallow: /zamowienie",
        "Disallow: /konto",
        "Disallow: /szukaj",
        "Disallow: /logowanie",
        "Disallow: /rejestracja",
        "Disallow: /wyloguj",
        "",
        "Sitemap: https://druk3d.pl/sitemap.xml",
        "",
      ].join("\n"),
    );
  });

  it("lets crawlers see the noindex of a hidden store and offers no sitemap", () => {
    const robots = buildRobots(origin, false);

    expect(robots).not.toContain("Disallow: /\n");
    expect(robots).not.toContain("Sitemap:");
    expect(robots).toContain("Disallow: /koszyk");
  });
});

describe("buildLlms", () => {
  it("describes the store, its categories and key pages", () => {
    const text = buildLlms(origin, seoStore(), content, null);

    expect(text).toContain("# Druk 3D\n\n> Wydruki 3D z magazynu i na zamówienie.\n");
    expect(text).toContain("Sklep ma 2 produktów w 2 kategoriach.");
    expect(text).toContain("drukujemy po opłaceniu zamówienia");
    expect(text).toContain("- [Lampki](https://druk3d.pl/c/lampki): Lampki nocne & klosze.");
    expect(text).toContain("  - [Nocne](https://druk3d.pl/c/nocne)\n");
    expect(text).toContain("- [Wszystkie produkty](https://druk3d.pl/katalog)");
    expect(text).toContain("(https://druk3d.pl/llms-full.txt)");
    expect(text).not.toContain("## Produkty");
  });

  it("mentions made-to-order products only when the store has some", () => {
    const stocked = {
      ...content,
      catalogue: { ...map, products: { ...map.products, made_to_order: 0 } },
    };

    expect(buildLlms(origin, seoStore(), stocked, null)).not.toContain("na zamówienie”");
  });

  it("links the store policies in their usual order", () => {
    const text = buildLlms(origin, seoStore(), content, null);

    expect(text).toContain(
      "## Zakupy i zasady\n\n- [Regulamin \\[sklepu\\]](https://druk3d.pl/regulamin)\n- [Polityka prywatności](https://druk3d.pl/polityka-prywatnosci)\n",
    );
    expect(buildLlms(origin, seoStore(), { ...content, legal: [] }, null)).not.toContain(
      "## Zakupy i zasady",
    );
  });

  it("lists every product with its price and availability in the full version", () => {
    const lines = products.map((product) => productLine(origin, product, "pl"));
    const text = buildLlms(origin, seoStore(), content, { lines, total: 2 });

    expect(text).toContain(
      "- [Lampka \\[Warstwa\\]](https://druk3d.pl/p/lampka-warstwa): 129,00 zł, na zamówienie, wysyłka w 4 dni robocze. Klosz drukowany spiralnie.",
    );
    expect(text).toContain("- [Podstawka](https://druk3d.pl/p/podstawka): 19,00 zł, w magazynie\n");
    expect(text).not.toContain("## Optional");
    expect(text).not.toContain("Lista jest skrócona");
  });

  it("says when the product list was cut to fit", () => {
    const text = buildLlms(origin, seoStore(), content, { lines: ["- [A](https://a)"], total: 2 });

    expect(text).toContain("Lista jest skrócona do 1 z 2 produktów.");
    expect(text).toContain("[mapie strony](https://druk3d.pl/sitemap.xml)");
  });
});

describe("linesWithinBudget", () => {
  it("keeps whole lines until the byte budget runs out", () => {
    expect(linesWithinBudget(["ąę", "abc", "d"], 9)).toEqual({
      lines: ["ąę", "abc"],
      bytes: 9,
      complete: false,
    });
    expect(linesWithinBudget(["a"], 2)).toEqual({ lines: ["a"], bytes: 2, complete: true });
  });
});
