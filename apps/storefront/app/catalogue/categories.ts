import type { Schemas } from "@multitenant/api-client";

export type Category = Schemas["CategoryResource"];

export function childrenOf(category: Category): Category[] {
  return category.children ?? [];
}

export function categoryPath(tree: readonly Category[], slug: string): Category[] {
  for (const category of tree) {
    if (category.slug === slug) {
      return [category];
    }

    const path = categoryPath(childrenOf(category), slug);

    if (path.length > 0) {
      return [category, ...path];
    }
  }

  return [];
}

export function categoryHref(category: Pick<Category, "slug">): string {
  return `/c/${encodeURIComponent(category.slug)}`;
}
