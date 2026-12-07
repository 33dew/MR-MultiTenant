import { unwrap } from "@multitenant/api-client";

import {
  type AdminCategory,
  type AdminProduct,
  type AdminStore,
  type ProductStatus,
  productStatuses,
} from "~/lib/admin-data";
import type { AdminApi } from "~/lib/api.server";
import { ADMIN_PAGE_SIZE, type ProductFilters } from "~/lib/list-params";
import { uploadMedia } from "~/media/media.server";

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

export async function countProducts(
  api: AdminApi,
  filters: ProductFilters,
  signal: AbortSignal,
): Promise<number> {
  const { meta } = await unwrap(
    api.GET("/v1/admin/products", {
      params: {
        query: {
          search: filters.search === "" ? undefined : filters.search,
          status: filters.status ?? undefined,
          page: 1,
          per_page: 1,
        },
      },
      signal,
    }),
  );

  return meta.total;
}

export async function countProductsByStatus(
  api: AdminApi,
  filters: ProductFilters,
  signal: AbortSignal,
): Promise<{ all: number; byStatus: Record<ProductStatus, number> }> {
  const [all, ...counts] = await Promise.all([
    countProducts(api, { ...filters, status: null }, signal),
    ...productStatuses.map(({ value }) =>
      countProducts(api, { ...filters, status: value }, signal),
    ),
  ]);
  const byStatus = Object.fromEntries(
    productStatuses.map(({ value }, index) => [value, counts[index] ?? 0]),
  ) as Record<ProductStatus, number>;

  return { all, byStatus };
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

export async function attachImages(api: AdminApi, productId: number, mediaIds: readonly number[]) {
  await unwrap(
    api.POST("/v1/admin/products/{product}/images", {
      params: { path: { product: productId } },
      body: { media_ids: [...mediaIds] },
    }),
  );
}

export async function uploadImages(api: AdminApi, productId: number, files: readonly File[]) {
  const uploaded = await uploadMedia(api, files);

  await attachImages(
    api,
    productId,
    uploaded.map((item) => item.id),
  );
}

export async function deleteImage(api: AdminApi, productId: number, imageId: number) {
  await unwrap(
    api.DELETE("/v1/admin/products/{product}/images/{image}", {
      params: { path: { product: productId, image: imageId } },
    }),
  );
}

export async function listStoreProducts(
  api: AdminApi,
  storeId: number,
  signal: AbortSignal,
): Promise<AdminProduct[]> {
  const products: AdminProduct[] = [];

  for (let page = 1; ; page += 1) {
    const { data, meta } = await unwrap(
      api.GET("/v1/admin/products", {
        params: { query: { page, per_page: 100 }, header: { "X-Store-Id": storeId } },
        signal,
      }),
    );

    products.push(...data);

    if (page >= meta.last_page) {
      return products;
    }
  }
}
