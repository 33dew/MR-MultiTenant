import type { Schemas } from "@multitenant/api-client";
import { formatMoney } from "@multitenant/ui";

import { ACCOUNT_PATH, LOGIN_PATH, LOGOUT_PATH, REGISTER_PATH } from "~/account/paths";
import { CART_PATH, CHECKOUT_PATH } from "~/cart/cart";
import { categoryHref } from "~/catalogue/categories";
import { CATALOGUE_PATH } from "~/catalogue/listing";
import { productHref, workingDays } from "~/catalogue/product";
import { SEARCH_PATH } from "~/components/search-form";
import { LEGAL_PATHS, type LegalSummary, legalLinks } from "~/legal/legal";

import type { SeoStore } from "./meta";

export type CatalogueMap = Schemas["CatalogueMapResource"];
export type MappedProduct = Schemas["MappedProductResource"];
export type LegalEntry = Pick<LegalSummary, "type" | "title" | "effective_from">;

export interface SiteContent {
  catalogue: CatalogueMap;
  legal: readonly LegalEntry[];
}

export interface SitemapEntry {
  path: string;
  lastmod: string | null;
}

export type SitemapFile = { kind: "pages" } | { kind: "products"; page: number };

export type SitemapPlan = { kind: "single" } | { kind: "index"; files: string[] };

export const ROBOTS_PATH = "/robots.txt";
export const SITEMAP_PATH = "/sitemap.xml";
export const SITEMAP_FILES_PATH = "/sitemaps";
export const SITEMAP_URL_LIMIT = 50_000;
export const LLMS_PATH = "/llms.txt";
export const LLMS_FULL_PATH = "/llms-full.txt";
export const LLMS_FULL_MAX_BYTES = 512 * 1024;

export const PRIVATE_PATHS = [
  CART_PATH,
  CHECKOUT_PATH,
  ACCOUNT_PATH,
  SEARCH_PATH,
  LOGIN_PATH,
  REGISTER_PATH,
  LOGOUT_PATH,
] as const;

const SITE_FILE_PATHS: ReadonlySet<string> = new Set([
  ROBOTS_PATH,
  SITEMAP_PATH,
  LLMS_PATH,
  LLMS_FULL_PATH,
]);

export function isSiteFile(pathname: string): boolean {
  return SITE_FILE_PATHS.has(pathname) || pathname.startsWith(`${SITEMAP_FILES_PATH}/`);
}

export function siteOrigin(store: Pick<SeoStore, "url">, requestUrl: URL): string {
  return (store.url ?? requestUrl.origin).replace(/\/+$/, "");
}

const xmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => xmlEntities[character] ?? character);
}

export function pageEntries({ catalogue, legal }: SiteContent): SitemapEntry[] {
  return [
    { path: "/", lastmod: catalogue.updated_at },
    { path: CATALOGUE_PATH, lastmod: catalogue.updated_at },
    ...catalogue.categories.map((category) => ({
      path: categoryHref(category),
      lastmod: category.updated_at,
    })),
    ...legal.map((document) => ({
      path: LEGAL_PATHS[document.type],
      lastmod: document.effective_from,
    })),
  ];
}

export function productEntries(products: readonly MappedProduct[]): SitemapEntry[] {
  return products.map((product) => ({ path: productHref(product), lastmod: product.updated_at }));
}

function xmlDocument(root: string, children: readonly string[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...children,
    `</${root}>`,
    "",
  ].join("\n");
}

function locElement(tag: string, origin: string, { path, lastmod }: SitemapEntry): string {
  const loc = `    <loc>${escapeXml(`${origin}${path}`)}</loc>`;

  return lastmod === null
    ? `  <${tag}>\n${loc}\n  </${tag}>`
    : `  <${tag}>\n${loc}\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n  </${tag}>`;
}

export function buildUrlset(origin: string, entries: readonly SitemapEntry[]): string {
  return xmlDocument(
    "urlset",
    entries.map((entry) => locElement("url", origin, entry)),
  );
}

export function sitemapFilePath(file: SitemapFile): string {
  return file.kind === "pages"
    ? `${SITEMAP_FILES_PATH}/pages.xml`
    : `${SITEMAP_FILES_PATH}/products-${file.page}.xml`;
}

export function parseSitemapFile(name: string): SitemapFile | null {
  if (name === "pages.xml") {
    return { kind: "pages" };
  }

  const match = /^products-([1-9]\d{0,5})\.xml$/.exec(name);

  return match?.[1] === undefined ? null : { kind: "products", page: Number(match[1]) };
}

export function sitemapPlan(content: SiteContent, limit = SITEMAP_URL_LIMIT): SitemapPlan {
  const { products } = content.catalogue;

  if (pageEntries(content).length + products.total <= limit) {
    return { kind: "single" };
  }

  const pages = Array.from({ length: products.last_page }, (_, index) =>
    sitemapFilePath({ kind: "products", page: index + 1 }),
  );

  return { kind: "index", files: [sitemapFilePath({ kind: "pages" }), ...pages] };
}

export function buildSitemapIndex(
  origin: string,
  files: readonly string[],
  lastmod: string | null,
): string {
  return xmlDocument(
    "sitemapindex",
    files.map((path) => locElement("sitemap", origin, { path, lastmod })),
  );
}

export function buildRobots(origin: string, indexable: boolean): string {
  const rules = ["User-agent: *", ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`), ""];

  return [...rules, ...(indexable ? [`Sitemap: ${origin}${SITEMAP_PATH}`, ""] : [])].join("\n");
}

function markdownText(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/([\\[\]*_`<>])/g, "\\$1")
    .trim();
}

function availabilityText(product: MappedProduct): string {
  if (product.availability === "made_to_order") {
    return product.lead_time_days === null
      ? "na zamówienie (drukowany po opłaceniu)"
      : `na zamówienie, wysyłka w ${workingDays(product.lead_time_days)}`;
  }

  return product.availability === "in_stock" ? "w magazynie" : "chwilowo niedostępny";
}

function categoryLines(origin: string, map: CatalogueMap): string[] {
  return map.categories.map((category) => {
    const link = `[${markdownText(category.name)}](${origin}${categoryHref(category)})`;
    const indent = category.parent_slug === null ? "" : "  ";

    return category.description === null
      ? `${indent}- ${link}`
      : `${indent}- ${link}: ${markdownText(category.description)}`;
  });
}

export function productLine(origin: string, product: MappedProduct, locale: string): string {
  const facts = [markdownText(formatMoney(product.price, locale)), availabilityText(product)].join(
    ", ",
  );
  const link = `[${markdownText(product.name)}](${origin}${productHref(product)})`;

  return product.summary === null
    ? `- ${link}: ${facts}`
    : `- ${link}: ${facts}. ${markdownText(product.summary)}`;
}

const encoder = new TextEncoder();

export interface LinesWithinBudget {
  lines: string[];
  bytes: number;
  complete: boolean;
}

export function linesWithinBudget(
  candidates: readonly string[],
  budget: number,
): LinesWithinBudget {
  const lines: string[] = [];
  let bytes = 0;

  for (const line of candidates) {
    const size = encoder.encode(`${line}\n`).length;

    if (bytes + size > budget) {
      return { lines, bytes, complete: false };
    }

    lines.push(line);
    bytes += size;
  }

  return { lines, bytes, complete: true };
}

export interface ProductList {
  lines: readonly string[];
  total: number;
}

export function buildLlms(
  origin: string,
  store: Pick<SeoStore, "name" | "seo">,
  { catalogue: map, legal }: SiteContent,
  products: ProductList | null,
): string {
  const description = store.seo.description ?? `Sklep internetowy ${store.name}.`;
  const lines = [
    `# ${markdownText(store.name)}`,
    "",
    `> ${markdownText(description)}`,
    "",
    `Sklep ma ${map.products.total} produktów w ${map.categories.length} kategoriach. Ceny są podane w złotych z VAT.`,
  ];

  if (map.products.made_to_order > 0) {
    lines.push(
      "Produkty oznaczone „na zamówienie” drukujemy po opłaceniu zamówienia; czas realizacji jest podany przy produkcie.",
    );
  }

  lines.push("", "## Kategorie", "", ...categoryLines(origin, map));
  lines.push(
    "",
    "## Najważniejsze strony",
    "",
    `- [Strona główna](${origin}/)`,
    `- [Wszystkie produkty](${origin}${CATALOGUE_PATH})`,
  );

  if (legal.length > 0) {
    lines.push(
      "",
      "## Zakupy i zasady",
      "",
      ...legalLinks(legal).map((link) => `- [${markdownText(link.label)}](${origin}${link.to})`),
    );
  }

  if (products !== null) {
    lines.push("", "## Produkty", "", ...products.lines);

    if (products.lines.length < products.total) {
      lines.push(
        "",
        `Lista jest skrócona do ${products.lines.length} z ${products.total} produktów. Adresy wszystkich produktów są w [mapie strony](${origin}${SITEMAP_PATH}).`,
      );
    }
  } else {
    lines.push(
      "",
      "## Optional",
      "",
      `- [Pełna lista produktów](${origin}${LLMS_FULL_PATH}): nazwy, ceny, dostępność i krótkie opisy`,
      `- [Mapa strony](${origin}${SITEMAP_PATH})`,
    );
  }

  return `${lines.join("\n")}\n`;
}
