import type { Schemas } from "@multitenant/api-client";

export type AdminStore = Schemas["App.Http.Resources.Admin.StoreResource"];
export type LayoutStore = Pick<AdminStore, "id" | "name" | "is_active" | "is_primary" | "theme">;
export type AdminCategory = Schemas["App.Http.Resources.Admin.CategoryResource"];
export type AdminProduct = Schemas["App.Http.Resources.Admin.ProductResource"];
export type ProductStatus = Schemas["ProductStatus"];
export type StoreCurrency = NonNullable<Schemas["CreateStoreRequest"]["currency"]>;

export const ADMIN_LOCALE = "pl";

export const currencies: readonly StoreCurrency[] = ["PLN"];

export const productStatuses: ReadonlyArray<{
  value: ProductStatus;
  label: string;
  plural: string;
  tone: "success" | "neutral";
  mark: "dot" | "hollow" | "square";
}> = [
  { value: "active", label: "Aktywny", plural: "Aktywne", tone: "success", mark: "dot" },
  { value: "draft", label: "Szkic", plural: "Szkice", tone: "neutral", mark: "hollow" },
  {
    value: "archived",
    label: "Zarchiwizowany",
    plural: "Archiwum",
    tone: "neutral",
    mark: "square",
  },
];

export function isProductStatus(value: unknown): value is ProductStatus {
  return productStatuses.some((status) => status.value === value);
}

export function isCurrency(value: unknown): value is StoreCurrency {
  return currencies.some((currency) => currency === value);
}

export interface FlatCategory {
  category: AdminCategory;
  depth: number;
  path: string[];
}

export function flattenCategories(
  tree: readonly AdminCategory[],
  depth = 0,
  parents: readonly string[] = [],
): FlatCategory[] {
  return tree.flatMap((category) => {
    const path = [...parents, category.name];

    return [
      { category, depth, path },
      ...flattenCategories(category.children ?? [], depth + 1, path),
    ];
  });
}

export function descendantIds(category: AdminCategory): Set<number> {
  const ids = new Set<number>([category.id]);

  for (const { category: child } of flattenCategories(category.children ?? [])) {
    ids.add(child.id);
  }

  return ids;
}

export function findCategory(
  tree: readonly AdminCategory[],
  id: number,
): AdminCategory | undefined {
  return flattenCategories(tree).find(({ category }) => category.id === id)?.category;
}
