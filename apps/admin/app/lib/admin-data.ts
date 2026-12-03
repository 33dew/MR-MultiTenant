import type { Schemas } from "@multitenant/api-client";

export type AdminStore = Schemas["App.Http.Resources.Admin.StoreResource"];
export type AdminCategory = Schemas["App.Http.Resources.Admin.CategoryResource"];
export type AdminProduct = Schemas["App.Http.Resources.Admin.ProductResource"];
export type ProductStatus = Schemas["ProductStatus"];
export type Currency = Schemas["Currency"];

export const ADMIN_LOCALE = "pl";

export const currencies: readonly Currency[] = ["PLN", "EUR", "USD"];

export const productStatuses: ReadonlyArray<{
  value: ProductStatus;
  label: string;
  tone: "success" | "neutral" | "warning";
}> = [
  { value: "active", label: "Aktywny", tone: "success" },
  { value: "draft", label: "Szkic", tone: "warning" },
  { value: "archived", label: "Zarchiwizowany", tone: "neutral" },
];

export function isProductStatus(value: unknown): value is ProductStatus {
  return productStatuses.some((status) => status.value === value);
}

export function isCurrency(value: unknown): value is Currency {
  return currencies.some((currency) => currency === value);
}

export function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

export function toInteger(value: unknown, fallback = 0): number {
  const number = typeof value === "number" ? value : Number(value);

  return Number.isInteger(number) ? number : fallback;
}

export interface FlatCategory {
  category: AdminCategory;
  depth: number;
}

export function flattenCategories(tree: readonly AdminCategory[], depth = 0): FlatCategory[] {
  return tree.flatMap((category) => [
    { category, depth },
    ...flattenCategories(category.children ?? [], depth + 1),
  ]);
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
