import { type ApiClient, isApiError, type Schemas, unwrap } from "@multitenant/api-client";
import type { StorePreset } from "@multitenant/ui";

import type { BlockSources, ProductList } from "./sources";
import type { BlockCategory, BlockData, BlockMedia, BlockProduct } from "./types";

export type BlockApi = ApiClient<"X-Store-Domain">;
export interface SourceCategory {
  slug: string;
  name: string;
  children?: readonly SourceCategory[] | null;
}
export type SourceProduct = Pick<
  Schemas["ProductSummaryResource"],
  "slug" | "name" | "price" | "availability" | "stock_quantity" | "images"
>;

export type SourceMedia = Pick<
  Schemas["MediaResource"],
  "id" | "url" | "alt" | "width" | "height" | "focal_point" | "variants"
>;

export interface LoadBlockDataOptions {
  preset: StorePreset;
  locale: string;
  signal: AbortSignal;
  categories?: () => Promise<readonly SourceCategory[]>;
  media?: (ids: readonly number[]) => Promise<readonly SourceMedia[]>;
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
  const [image] = [...(product.images ?? [])]
    .filter((item): item is typeof item & { url: string } => item.url !== null)
    .sort((a, b) => a.position - b.position || a.id - b.id);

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

export function toBlockMedia(media: SourceMedia): BlockMedia | null {
  if (media.url === null) {
    return null;
  }

  return {
    id: media.id,
    url: media.url,
    alt: media.alt,
    width: media.width,
    height: media.height,
    focalPoint: media.focal_point,
    variants: media.variants.map(({ width, height, url }) => ({ width, height, url })),
  };
}

export function blockMediaById(media: readonly SourceMedia[]): Record<string, BlockMedia> {
  return Object.fromEntries(
    media.flatMap((item) => {
      const mapped = toBlockMedia(item);

      return mapped === null ? [] : [[String(item.id), mapped]];
    }),
  );
}

export interface ResolvedSources {
  categories: readonly SourceCategory[];
  lists: ReadonlyArray<{ key: string; products: readonly SourceProduct[] }>;
  picked: readonly SourceProduct[];
  media?: readonly SourceMedia[];
}

export function toBlockData(
  preset: StorePreset,
  locale: string,
  { categories, lists, picked, media = [] }: ResolvedSources,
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
    media: blockMediaById(media),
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

async function publishedMedia(api: BlockApi, ids: readonly number[], signal: AbortSignal) {
  if (ids.length === 0) {
    return [];
  }

  const { data } = await unwrap(
    api.GET("/v1/media", { params: { query: { "ids[]": [...ids] } }, signal }),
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
  const [categories, lists, picked, media] = await Promise.all([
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
    settle(
      "media",
      () =>
        sources.media.length === 0
          ? Promise.resolve([])
          : (options.media?.(sources.media) ?? publishedMedia(api, sources.media, signal)),
      [] as readonly SourceMedia[],
      options,
    ),
  ]);

  return toBlockData(options.preset, options.locale, { categories, lists, picked, media });
}
