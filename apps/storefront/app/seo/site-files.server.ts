import { createHash } from "node:crypto";

import { unwrap } from "@multitenant/api-client";
import { data } from "react-router";

import type { StorefrontRequest } from "~/store/storefront.server";

import type { MappedProduct, SiteContent } from "./site-files";

type SiteRequest = Pick<StorefrontRequest, "api" | "store">;

export async function fetchSiteContent(
  { api, store }: SiteRequest,
  signal: AbortSignal,
): Promise<SiteContent> {
  if (!store.seo.indexable) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  const [{ data: catalogue }, { data: legal }] = await Promise.all([
    unwrap(api.GET("/v1/sitemap", { signal })),
    unwrap(api.GET("/v1/legal", { signal })),
  ]);

  return { catalogue, legal };
}

export async function fetchProductPage(
  { api }: SiteRequest,
  page: number,
  signal: AbortSignal,
): Promise<MappedProduct[]> {
  const { data: products } = await unwrap(
    api.GET("/v1/sitemap/products/{page}", { params: { path: { page } }, signal }),
  );

  return products;
}

export async function* productPages(
  request: SiteRequest,
  content: SiteContent,
  signal: AbortSignal,
): AsyncGenerator<MappedProduct[]> {
  for (let page = 1; page <= content.catalogue.products.last_page; page++) {
    yield await fetchProductPage(request, page, signal);
  }
}

export function entityTag(body: string): string {
  return `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`;
}

export function textFile(request: Request, body: string, contentType: string): Response {
  const etag = entityTag(body);
  const headers = {
    "Content-Type": `${contentType}; charset=utf-8`,
    "Cache-Control": "public, no-cache",
    ETag: etag,
  };
  const matches = (request.headers.get("If-None-Match") ?? "")
    .split(",")
    .map((tag) => tag.trim().replace(/^W\//, ""))
    .includes(etag);

  return matches ? new Response(null, { status: 304, headers }) : new Response(body, { headers });
}
