import type { Schemas } from "@multitenant/api-client";

export type ProductSort = Schemas["ProductSort"];

export const DEFAULT_SORT: ProductSort = "position";
export const CATALOGUE_PATH = "/katalog";
export const PRODUCTS_PER_PAGE = 24;
export const SEARCH_MAX_LENGTH = 100;

export const sortOptions: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: "position", label: "Polecane" },
  { value: "newest", label: "Najnowsze" },
  { value: "price", label: "Cena: od najniższej" },
  { value: "-price", label: "Cena: od najwyższej" },
  { value: "name", label: "Nazwa A–Z" },
];

export interface ListParams {
  sort: ProductSort;
  page: number;
}

function isSort(value: string | null): value is ProductSort {
  return sortOptions.some((option) => option.value === value);
}

function parsePage(value: string | null): number {
  if (value === null || !/^[1-9]\d{0,5}$/.test(value)) {
    return 1;
  }

  return Number(value);
}

export function parseListParams(params: URLSearchParams): ListParams {
  const sort = params.get("sort");

  return {
    sort: isSort(sort) ? sort : DEFAULT_SORT,
    page: parsePage(params.get("strona")),
  };
}

export function parseSearchQuery(params: URLSearchParams): string {
  return (params.get("q") ?? "").trim().replace(/\s+/g, " ").slice(0, SEARCH_MAX_LENGTH);
}

export function listHref(
  pathname: string,
  current: URLSearchParams,
  changes: Partial<ListParams>,
): string {
  const params = new URLSearchParams(current);

  if (changes.sort !== undefined) {
    params.delete("strona");

    if (changes.sort === DEFAULT_SORT) {
      params.delete("sort");
    } else {
      params.set("sort", changes.sort);
    }
  }

  if (changes.page !== undefined) {
    if (changes.page <= 1) {
      params.delete("strona");
    } else {
      params.set("strona", String(changes.page));
    }
  }

  const query = params.toString();

  return query === "" ? pathname : `${pathname}?${query}`;
}

export type PageItem = number | `gap-${number}`;

export function paginationItems(current: number, last: number): PageItem[] {
  if (last <= 7) {
    return Array.from({ length: last }, (_, index) => index + 1);
  }

  const pages = new Set([1, last, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
  const items: PageItem[] = [];

  for (const page of sorted) {
    const previous = items.at(-1);

    if (typeof previous === "number" && page - previous > 1) {
      items.push(page - previous === 2 ? previous + 1 : `gap-${previous}`);
    }

    items.push(page);
  }

  return items;
}

const productForms: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "produkt",
  few: "produkty",
  many: "produktów",
};

const polishPlurals = new Intl.PluralRules("pl");

export function productCountLabel(total: number): string {
  return `${total} ${productForms[polishPlurals.select(total)] ?? "produktu"}`;
}
