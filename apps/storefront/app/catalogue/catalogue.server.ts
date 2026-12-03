import { isApiError, unwrap } from "@multitenant/api-client";
import { data, redirect } from "react-router";

import type { StorefrontApi } from "~/lib/api.server";

import type { Category } from "./categories";
import { type ListParams, listHref, PRODUCTS_PER_PAGE } from "./listing";
import type { Product } from "./product";

export interface ProductQuery extends ListParams {
  category?: string;
  search?: string;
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
  { category, search, sort, page }: ProductQuery,
  signal: AbortSignal,
  perPage = PRODUCTS_PER_PAGE,
) {
  try {
    return await unwrap(
      api.GET("/v1/products", {
        params: { query: { category, search, sort, page, per_page: perPage } },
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
      notFound();
    }

    throw error;
  }
}

export function redirectBeyondLastPage(
  url: URL,
  { current_page, last_page, total }: { current_page: number; last_page: number; total: number },
): void {
  if (total > 0 && current_page > last_page) {
    throw redirect(listHref(url.pathname, url.searchParams, { page: last_page }));
  }
}
