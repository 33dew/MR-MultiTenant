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

const productForms: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "produkt",
  few: "produkty",
  many: "produktów",
};

const polishPlurals = new Intl.PluralRules("pl");

export function productCountLabel(total: number): string {
  return `${total} ${productForms[polishPlurals.select(total)] ?? "produktu"}`;
}

export type Availability = Schemas["ProductAvailability"];
export type ProductFacets = Schemas["ProductFacetsResource"];

export const AVAILABILITY_PARAM = "dostepnosc";
export const PRICE_MIN_PARAM = "cena-od";
export const PRICE_MAX_PARAM = "cena-do";
const FILTER_KEYS = [AVAILABILITY_PARAM, PRICE_MIN_PARAM, PRICE_MAX_PARAM] as const;
const MAX_PRICE = 1_000_000;

export const availabilityOptions: ReadonlyArray<{
  value: Availability;
  param: string;
  label: string;
}> = [
  { value: "in_stock", param: "w-magazynie", label: "W magazynie" },
  { value: "made_to_order", param: "na-zamowienie", label: "Na zamówienie" },
  { value: "out_of_stock", param: "niedostepne", label: "Niedostępne" },
];

export interface ListFilters {
  availability: Availability[];
  priceMin: number | null;
  priceMax: number | null;
}

export const NO_FILTERS: ListFilters = { availability: [], priceMin: null, priceMax: null };

function parsePrice(value: string | null): number | null {
  const normalized = value?.trim().replace(/\s/g, "").replace(",", ".") ?? "";

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const zloty = Number(normalized);

  return zloty > MAX_PRICE ? null : Math.round(zloty * 100);
}

export function formatPriceParam(minor: number): string {
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2);
}

export function parseListFilters(params: URLSearchParams): ListFilters {
  const requested = new Set(params.getAll(AVAILABILITY_PARAM));
  const availability = availabilityOptions
    .filter((option) => requested.has(option.param))
    .map((option) => option.value);
  const min = parsePrice(params.get(PRICE_MIN_PARAM));
  const max = parsePrice(params.get(PRICE_MAX_PARAM));
  const swap = min !== null && max !== null && min > max;

  return {
    availability: availability.length === availabilityOptions.length ? [] : availability,
    priceMin: swap ? max : min,
    priceMax: swap ? min : max,
  };
}

export function hasFilters(filters: ListFilters): boolean {
  return filters.availability.length > 0 || filters.priceMin !== null || filters.priceMax !== null;
}

export function filterQuery(filters: ListFilters): {
  "availability[]"?: Availability[];
  price_min?: number;
  price_max?: number;
} {
  return {
    "availability[]": filters.availability.length > 0 ? filters.availability : undefined,
    price_min: filters.priceMin ?? undefined,
    price_max: filters.priceMax ?? undefined,
  };
}

function hrefOf(pathname: string, params: URLSearchParams): string {
  const query = params.toString();

  return query === "" ? pathname : `${pathname}?${query}`;
}

export function filterParams(filters: ListFilters): URLSearchParams {
  const params = new URLSearchParams();

  for (const option of availabilityOptions) {
    if (filters.availability.includes(option.value)) {
      params.append(AVAILABILITY_PARAM, option.param);
    }
  }

  if (filters.priceMin !== null) {
    params.set(PRICE_MIN_PARAM, formatPriceParam(filters.priceMin));
  }

  if (filters.priceMax !== null) {
    params.set(PRICE_MAX_PARAM, formatPriceParam(filters.priceMax));
  }

  return params;
}

export function filtersSearch(filters: ListFilters): string {
  const query = filterParams(filters).toString();

  return query === "" ? "" : `?${query}`;
}

function withFiltersHref(pathname: string, current: URLSearchParams, filters: ListFilters): string {
  const params = new URLSearchParams(current);

  for (const key of [...FILTER_KEYS, "strona"]) {
    params.delete(key);
  }

  for (const [key, value] of filterParams(filters)) {
    params.append(key, value);
  }

  return hrefOf(pathname, params);
}

export function clearFiltersHref(pathname: string, current: URLSearchParams): string {
  return withFiltersHref(pathname, current, NO_FILTERS);
}

export type ActiveFilter =
  | { kind: "availability"; value: Availability }
  | { kind: "price-min" }
  | { kind: "price-max" };

function withoutFilter(filters: ListFilters, filter: ActiveFilter): ListFilters {
  if (filter.kind === "price-min") {
    return { ...filters, priceMin: null };
  }

  if (filter.kind === "price-max") {
    return { ...filters, priceMax: null };
  }

  return {
    ...filters,
    availability: filters.availability.filter((value) => value !== filter.value),
  };
}

export function withoutFilterHref(
  pathname: string,
  current: URLSearchParams,
  filters: ListFilters,
  filter: ActiveFilter,
): string {
  return withFiltersHref(pathname, current, withoutFilter(filters, filter));
}

export function activeFilters(filters: ListFilters): ActiveFilter[] {
  return [
    ...filters.availability.map((value) => ({ kind: "availability" as const, value })),
    ...(filters.priceMin === null ? [] : [{ kind: "price-min" as const }]),
    ...(filters.priceMax === null ? [] : [{ kind: "price-max" as const }]),
  ];
}

export interface ListingSeo {
  canonicalPath: string;
  noindex: boolean;
}

export function listingSeo(pathname: string, params: ListParams, filters: ListFilters): ListingSeo {
  if (hasFilters(filters) || params.sort !== DEFAULT_SORT) {
    return { canonicalPath: pathname, noindex: true };
  }

  return {
    canonicalPath: params.page > 1 ? `${pathname}?strona=${params.page}` : pathname,
    noindex: false,
  };
}
