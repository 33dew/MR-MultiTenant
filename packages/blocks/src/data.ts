import { DEFAULT_STORE_PRESET, isStorePreset } from "@multitenant/ui";

import type { BlockCategory, BlockData, BlockMedia, BlockProduct } from "./types";

export const emptyBlockData: BlockData = {
  preset: DEFAULT_STORE_PRESET,
  locale: "pl",
  categories: [],
  products: {},
  lists: {},
  media: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function blockData(metadata: unknown): BlockData {
  if (!isRecord(metadata)) {
    return emptyBlockData;
  }

  return {
    preset: isStorePreset(metadata.preset) ? metadata.preset : emptyBlockData.preset,
    locale: typeof metadata.locale === "string" ? metadata.locale : emptyBlockData.locale,
    categories: Array.isArray(metadata.categories)
      ? (metadata.categories as BlockCategory[])
      : emptyBlockData.categories,
    products: isRecord(metadata.products)
      ? (metadata.products as Record<string, BlockProduct>)
      : emptyBlockData.products,
    lists: isRecord(metadata.lists)
      ? (metadata.lists as Record<string, string[]>)
      : emptyBlockData.lists,
    media: isRecord(metadata.media)
      ? (metadata.media as Record<string, BlockMedia>)
      : emptyBlockData.media,
  };
}

export function blockProduct(data: BlockData, slug: string): BlockProduct | null {
  return Object.hasOwn(data.products, slug) ? (data.products[slug] ?? null) : null;
}

export function blockList(data: BlockData, key: string): readonly string[] {
  const list = Object.hasOwn(data.lists, key) ? data.lists[key] : undefined;

  return Array.isArray(list) ? list : [];
}

export function findCategory(
  categories: readonly BlockCategory[],
  slug: string,
): BlockCategory | null {
  for (const category of categories) {
    if (category.slug === slug) {
      return category;
    }

    const child = findCategory(category.children, slug);

    if (child !== null) {
      return child;
    }
  }

  return null;
}

const polishLetters: Record<string, string> = { ł: "l", Ł: "l" };

export function anchorId(text: string): string {
  return text
    .replace(/[łŁ]/g, (letter) => polishLetters[letter] ?? letter)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
