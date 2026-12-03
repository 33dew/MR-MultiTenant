import { unwrap } from "@multitenant/api-client";

import type { AdminCategory, AdminStore } from "~/lib/admin-data";
import type { AdminApi } from "~/lib/api.server";
import { ADMIN_PAGE_SIZE, type ProductFilters } from "~/lib/list-params";

export interface StoreCategories {
  store: Pick<AdminStore, "id" | "name">;
  categories: AdminCategory[];
}

export async function listProducts(api: AdminApi, filters: ProductFilters, signal: AbortSignal) {
  return unwrap(
    api.GET("/v1/admin/products", {
      params: {
        query: {
          search: filters.search === "" ? undefined : filters.search,
          status: filters.status ?? undefined,
          page: filters.page,
          per_page: ADMIN_PAGE_SIZE,
        },
      },
      signal,
    }),
  );
}

export async function getProduct(api: AdminApi, id: number, signal: AbortSignal) {
  const { data } = await unwrap(
    api.GET("/v1/admin/products/{product}", { params: { path: { product: id } }, signal }),
  );

  return data;
}

export async function categoriesByStore(
  api: AdminApi,
  stores: readonly AdminStore[],
  signal: AbortSignal,
): Promise<StoreCategories[]> {
  return Promise.all(
    stores.map(async (store) => {
      const { data } = await unwrap(
        api.GET("/v1/admin/categories", {
          params: { header: { "X-Store-Id": store.id } },
          signal,
        }),
      );

      return { store: { id: store.id, name: store.name }, categories: data };
    }),
  );
}

export async function uploadImage(api: AdminApi, productId: number, image: File, alt: string) {
  const body = new FormData();
  body.append("image", image);

  if (alt !== "") {
    body.append("alt", alt);
  }

  await unwrap(
    api.POST("/v1/admin/products/{product}/images", {
      params: { path: { product: productId } },
      body: { image: image.name, alt: alt === "" ? null : alt },
      bodySerializer: () => body,
    }),
  );
}

export async function deleteImage(api: AdminApi, productId: number, imageId: number) {
  await unwrap(
    api.DELETE("/v1/admin/products/{product}/images/{image}", {
      params: { path: { product: productId, image: imageId } },
    }),
  );
}
