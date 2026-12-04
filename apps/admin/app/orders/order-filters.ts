import { isOrderStatus, type OrderStatus } from "@multitenant/ui";

export const SEARCH_MAX_LENGTH = 100;

export interface OrderFilters {
  search: string;
  status: OrderStatus | null;
  dateFrom: string | null;
  dateTo: string | null;
  customerId: number | null;
  page: number;
}

export const noOrderFilters: OrderFilters = {
  search: "",
  status: null,
  dateFrom: null,
  dateTo: null,
  customerId: null,
  page: 1,
};

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDate(value: string | null): string | null {
  const match = value === null ? null : DATE.exec(value.trim());

  if (match === null) {
    return null;
  }

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 0));

  return date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
    ? date.toISOString().slice(0, 10)
    : null;
}

function positiveInteger(value: string | null): number | null {
  return value !== null && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : null;
}

export function parseOrderFilters(params: URLSearchParams): OrderFilters {
  const status = params.get("status");
  const from = parseDate(params.get("od"));
  const to = parseDate(params.get("do"));
  const swapped = from !== null && to !== null && from > to;

  return {
    search: (params.get("q") ?? "").trim().replace(/\s+/g, " ").slice(0, SEARCH_MAX_LENGTH),
    status: isOrderStatus(status) ? status : null,
    dateFrom: swapped ? to : from,
    dateTo: swapped ? from : to,
    customerId: positiveInteger(params.get("klient")),
    page: positiveInteger(params.get("page")) ?? 1,
  };
}

export function hasOrderFilters(filters: OrderFilters): boolean {
  return (
    filters.search !== "" ||
    filters.status !== null ||
    filters.dateFrom !== null ||
    filters.dateTo !== null ||
    filters.customerId !== null
  );
}

export function orderQuery(filters: OrderFilters, perPage: number) {
  return {
    search: filters.search === "" ? undefined : filters.search,
    status: filters.status ?? undefined,
    date_from: filters.dateFrom ?? undefined,
    date_to: filters.dateTo ?? undefined,
    customer_id: filters.customerId ?? undefined,
    page: filters.page,
    per_page: perPage,
  };
}
