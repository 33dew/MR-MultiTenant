import { isMediaField, MAX_PAGE_MEDIA, mediaId } from "./media";
import type { PageDocument, ProductGridProps } from "./types";

export const MAX_GRID_PRODUCTS = 12;
export const MAX_PAGE_PRODUCTS = 48;
export const MAX_PAGE_LISTS = 8;

export interface ProductList {
  key: string;
  source: "newest" | "category";
  category: string | null;
  limit: number;
}

export interface BlockSources {
  categories: string[];
  products: string[];
  lists: ProductList[];
  media: number[];
}

export function gridLimit(limit: unknown): number {
  return typeof limit === "number" && Number.isInteger(limit)
    ? Math.min(Math.max(limit, 1), MAX_GRID_PRODUCTS)
    : 4;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is Record<string, unknown> => typeof item === "object" && item !== null,
      )
    : [];
}

export function productListKey(
  props: Partial<Pick<ProductGridProps, "source" | "category">>,
): string | null {
  if (props.source === "newest") {
    return "newest";
  }

  const category = text(props.category);

  return props.source === "category" && category !== "" ? `category:${category}` : null;
}

export function manualProducts(props: Partial<ProductGridProps>): string[] {
  const slugs = records(props.products)
    .map((item) => text(item.product))
    .filter((slug) => slug !== "");

  return [...new Set(slugs)].slice(0, gridLimit(props.limit));
}

function collectMedia(value: unknown, media: Set<number>): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectMedia(item, media);
    }

    return;
  }

  if (typeof value !== "object" || value === null) {
    return;
  }

  for (const [key, item] of Object.entries(value)) {
    const id = isMediaField(key) ? mediaId(item) : null;

    if (id !== null) {
      media.add(id);
    } else if (!isMediaField(key)) {
      collectMedia(item, media);
    }
  }
}

export function pageMediaIds(page: PageDocument): number[] {
  const media = new Set<number>();

  for (const block of page.content) {
    collectMedia(block.props, media);
  }

  return [...media];
}

export function exceedsMediaLimit(page: PageDocument): boolean {
  return pageMediaIds(page).length > MAX_PAGE_MEDIA;
}

export function collectBlockSources(page: PageDocument): BlockSources {
  const categories = new Set<string>();
  const products = new Set<string>();
  const lists = new Map<string, ProductList>();

  for (const block of page.content) {
    if (block.type === "CategoryTiles") {
      for (const item of records(block.props.items)) {
        const slug = text(item.category);

        if (slug !== "") {
          categories.add(slug);
        }
      }
    }

    if (block.type !== "ProductGrid") {
      continue;
    }

    const props = block.props as Partial<ProductGridProps>;

    if (props.source === "manual") {
      for (const slug of manualProducts(props)) {
        if (products.size < MAX_PAGE_PRODUCTS) {
          products.add(slug);
        }
      }

      continue;
    }

    const key = productListKey(props);

    if (key === null || (!lists.has(key) && lists.size >= MAX_PAGE_LISTS)) {
      continue;
    }

    const limit = gridLimit(props.limit);
    const known = lists.get(key);

    lists.set(key, {
      key,
      source: props.source === "category" ? "category" : "newest",
      category: props.source === "category" ? text(props.category) : null,
      limit: Math.max(limit, known?.limit ?? 0),
    });
  }

  return {
    categories: [...categories],
    products: [...products],
    lists: [...lists.values()],
    media: pageMediaIds(page).slice(0, MAX_PAGE_MEDIA),
  };
}
