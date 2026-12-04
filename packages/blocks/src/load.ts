import { type ApiClient, isApiError, type Schemas, unwrap } from "@multitenant/api-client";
import type { StorePreset } from "@multitenant/ui";

import type { BlockSources, ProductList } from "./sources";
import type { BlockCategory, BlockData, BlockProduct } from "./types";

export type BlockApi = ApiClient<"X-Store-Domain">;
export type SourceCategory = Pick<Schemas["CategoryResource"], "slug" | "name" | "children">;
export type SourceProduct = Pick<
  Schemas["ProductSummaryResource"],
  "slug" | "name" | "price" | "availability" | "stock_quantity" | "images"
>;

export interface LoadBlockDataOptions {
  preset: StorePreset;
  locale: string;
  signal: AbortSignal;
  categories?: () => Promise<readonly SourceCategory[]>;
  onSourceError?: (source: string, error: unknown) => void;
}

export function categoryHref(slug: string): string {
  return `/c/${encodeURIComponent(slug)}`;
}

export function productHref(slug: string): string {
  return `/p/${encodeURIComponent(slug)}`;
}

export function toBlockCategories(tree: readonly SourceCategory[]): BlockCategory[] {
  return tree.map((category) => ({
    slug: category.slug,
    name: category.name,
    href: categoryHref(category.slug),
    children: toBlockCategories(category.children ?? []),
  }));
}

export function toBlockProduct(product: SourceProduct): BlockProduct {
  const [image] = [...(product.images ?? [])].sort(
    (a, b) => a.position - b.position || a.id - b.id,
  );

  return {
    slug: product.slug,
    name: product.name,
    href: productHref(product.slug),
    price: product.price,
    availability: product.availability,
    stockQuantity: product.stock_quantity,
    image: image === undefined ? null : { src: image.url, alt: image.alt },
  };
}

export interface ResolvedSources {
  categories: readonly SourceCategory[];
  lists: ReadonlyArray<{ key: string; products: readonly SourceProduct[] }>;
  picked: readonly SourceProduct[];
}

export function toBlockData(
  preset: StorePreset,
  locale: string,
  { categories, lists, picked }: ResolvedSources,
): BlockData {
  const products = new Map<string, BlockProduct>();
  const remember = (product: SourceProduct) => {
    if (!products.has(product.slug)) {
      products.set(product.slug, toBlockProduct(product));
    }

    return product.slug;
  };

  for (const product of picked) {
    remember(product);
  }

  const listed = new Map(lists.map(({ key, products: list }) => [key, list.map(remember)]));

  return {
    preset,
    locale,
    categories: toBlockCategories(categories),
    products: Object.fromEntries(products),
    lists: Object.fromEntries(listed),
  };
}

async function settle<T>(
  source: string,
  load: () => Promise<T>,
  fallback: T,
  { signal, onSourceError }: LoadBlockDataOptions,
): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (signal.aborted) {
      throw error;
    }

    if (!isApiError(error, 404) && !isApiError(error, 422)) {
      onSourceError?.(source, error);
    }

    return fallback;
  }
}

async function productList(api: BlockApi, list: ProductList, signal: AbortSignal) {
  const { data } = await unwrap(
    api.GET("/v1/products", {
      params: {
        query: {
          sort: list.source === "newest" ? "newest" : "position",
          category: list.category ?? undefined,
          per_page: list.limit,
        },
      },
      signal,
    }),
  );

  return data;
}

async function pickedProducts(api: BlockApi, slugs: readonly string[], signal: AbortSignal) {
  if (slugs.length === 0) {
    return [];
  }

  const { data } = await unwrap(
    api.GET("/v1/products", {
      params: { query: { "slugs[]": [...slugs], per_page: slugs.length } },
      signal,
    }),
  );

  return data;
}

async function storeCategories(api: BlockApi, signal: AbortSignal) {
  const { data } = await unwrap(api.GET("/v1/categories", { signal }));

  return data;
}

export async function loadBlockData(
  api: BlockApi,
  sources: BlockSources,
  options: LoadBlockDataOptions,
): Promise<BlockData> {
  const { signal } = options;
  const [categories, lists, picked] = await Promise.all([
    settle(
      "categories",
      options.categories ?? (() => storeCategories(api, signal)),
      [] as readonly SourceCategory[],
      options,
    ),
    Promise.all(
      sources.lists.map(async (list) => ({
        key: list.key,
        products: await settle(
          `list ${list.key}`,
          () => productList(api, list, signal),
          [] as readonly SourceProduct[],
          options,
        ),
      })),
    ),
    settle(
      "picked products",
      () => pickedProducts(api, sources.products, signal),
      [] as readonly SourceProduct[],
      options,
    ),
  ]);

  return toBlockData(options.preset, options.locale, { categories, lists, picked });
}
