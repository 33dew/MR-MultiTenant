import { isProductStatus, type ProductStatus } from "./admin-data";

export const ADMIN_PAGE_SIZE = 25;

export interface ProductFilters {
  search: string;
  status: ProductStatus | null;
  page: number;
}

export function parseProductFilters(params: URLSearchParams): ProductFilters {
  const status = params.get("status");
  const page = params.get("page") ?? "";

  return {
    search: (params.get("q") ?? "").trim().slice(0, 100),
    status: isProductStatus(status) ? status : null,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

export function pageHref(params: URLSearchParams, page: number): string {
  const next = new URLSearchParams(params);

  if (page <= 1) {
    next.delete("page");
  } else {
    next.set("page", String(page));
  }

  const query = next.toString();

  return query === "" ? "?" : `?${query}`;
}

export interface CustomerFilters {
  search: string;
  page: number;
}

export function parseCustomerFilters(params: URLSearchParams): CustomerFilters {
  const page = params.get("page") ?? "";

  return {
    search: (params.get("q") ?? "").trim().replace(/\s+/g, " ").slice(0, 100),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

export function filterHref(params: URLSearchParams, name: string, value: string | null): string {
  const next = new URLSearchParams(params);

  next.delete("page");

  if (value === null) {
    next.delete(name);
  } else {
    next.set(name, value);
  }

  const query = next.toString();

  return query === "" ? "?" : `?${query}`;
}
