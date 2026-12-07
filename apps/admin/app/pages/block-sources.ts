import {
  type BlockSources,
  gridLimit,
  MAX_PAGE_MEDIA,
  mediaId,
  type ProductList,
} from "@multitenant/blocks";

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,254})$/;
const MAX_SOURCES = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function slugs(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((item): item is string => typeof item === "string" && SLUG.test(item)),
        ),
      ].slice(0, MAX_SOURCES)
    : [];
}

function productList(value: unknown): ProductList | null {
  if (!isRecord(value)) {
    return null;
  }

  if (value.source === "newest") {
    return { key: "newest", source: "newest", category: null, limit: gridLimit(value.limit) };
  }

  const category = value.category;

  if (value.source !== "category" || typeof category !== "string" || !SLUG.test(category)) {
    return null;
  }

  return {
    key: `category:${category}`,
    source: "category",
    category,
    limit: gridLimit(value.limit),
  };
}

function mediaIds(value: unknown): number[] {
  return Array.isArray(value)
    ? [...new Set(value.map(mediaId).filter((id) => id !== null))].slice(0, MAX_PAGE_MEDIA)
    : [];
}

export function parseBlockSources(value: unknown): BlockSources {
  if (!isRecord(value)) {
    return { categories: [], products: [], lists: [], media: [] };
  }

  const lists = new Map<string, ProductList>();

  for (const item of Array.isArray(value.lists) ? value.lists.slice(0, MAX_SOURCES) : []) {
    const list = productList(item);

    if (list !== null) {
      lists.set(list.key, {
        ...list,
        limit: Math.max(list.limit, lists.get(list.key)?.limit ?? 0),
      });
    }
  }

  return {
    categories: slugs(value.categories),
    products: slugs(value.products),
    lists: [...lists.values()],
    media: mediaIds(value.media),
  };
}

export function blockSourcesKey(sources: BlockSources): string {
  return JSON.stringify({
    products: [...sources.products].sort(),
    lists: sources.lists.map(({ key, limit }) => `${key}:${limit}`).sort(),
    media: [...sources.media].sort((a, b) => a - b),
  });
}
