import { isApiError, unwrap } from "@multitenant/api-client";
import { data, redirect } from "react-router";

import type { StorefrontApi } from "~/lib/api.server";

import { type Category, categoryHref } from "./categories";
import {
  filterQuery,
  type ListFilters,
  type ListParams,
  listHref,
  NO_FILTERS,
  PRODUCTS_PER_PAGE,
} from "./listing";
import { type Product, productHref } from "./product";

export interface ProductQuery extends ListParams {
  category?: string;
  search?: string;
  filters?: ListFilters;
}

function notFound(): never {
  throw data(null, { status: 404, statusText: "Not Found" });
}

export async function fetchCategories(
  api: StorefrontApi,
  signal: AbortSignal,
): Promise<Category[]> {
  const { data: categories } = await unwrap(api.GET("/v1/categories", { signal }));

  return categories;
}

export async function fetchProducts(
  api: StorefrontApi,
  { category, search, sort, page, filters = NO_FILTERS }: ProductQuery,
  signal: AbortSignal,
  perPage = PRODUCTS_PER_PAGE,
) {
  try {
    return await unwrap(
      api.GET("/v1/products", {
        params: {
          query: { category, search, sort, page, per_page: perPage, ...filterQuery(filters) },
        },
        signal,
      }),
    );
  } catch (error) {
    if (category !== undefined && isApiError(error, 422) && "category" in error.validationErrors) {
      notFound();
    }

    throw error;
  }
}

export async function fetchProduct(
  api: StorefrontApi,
  slug: string,
  signal: AbortSignal,
): Promise<Product> {
  try {
    const { data: product } = await unwrap(
      api.GET("/v1/products/{slug}", { params: { path: { slug } }, signal }),
    );

    return product;
  } catch (error) {
    if (isApiError(error, 404)) {
      await redirectRenamed(api, "products", slug, signal);
      notFound();
    }

    throw error;
  }
}

export async function redirectRenamed(
  api: StorefrontApi,
  kind: "products" | "categories",
  slug: string,
  signal: AbortSignal,
  search = "",
): Promise<void> {
  const target = await findRenamedSlug(api, kind, slug, signal);

  if (target !== null && target !== slug) {
    const path =
      kind === "products" ? productHref({ slug: target }) : categoryHref({ slug: target });

    throw permanentRedirect(`${path}${search}`);
  }
}

export function permanentRedirect(location: string): Response {
  return redirect(location, { status: 301, headers: { "Cache-Control": "no-store" } });
}

async function findRenamedSlug(
  api: StorefrontApi,
  kind: "products" | "categories",
  slug: string,
  signal: AbortSignal,
): Promise<string | null> {
  try {
    const { data } = await unwrap(
      kind === "products"
        ? api.GET("/v1/redirects/products/{slug}", { params: { path: { slug } }, signal })
        : api.GET("/v1/redirects/categories/{slug}", { params: { path: { slug } }, signal }),
    );

    return data.slug;
  } catch (error) {
    if (isApiError(error, 404)) {
      return null;
    }

    throw error;
  }
}

export function redirectToCanonical(url: URL, canonicalPath: string): void {
  if (url.pathname !== canonicalPath) {
    throw permanentRedirect(`${canonicalPath}${url.search}`);
  }
}

export function redirectBeyondLastPage(
  url: URL,
  { current_page, last_page }: { current_page: number; last_page: number },
): void {
  if (current_page > last_page) {
    throw redirect(listHref(url.pathname, url.searchParams, { page: last_page }));
  }
}
