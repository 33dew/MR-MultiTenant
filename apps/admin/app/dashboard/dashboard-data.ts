import type { Money, Schemas } from "@multitenant/api-client";
import { type OrderStatus, orderStatuses } from "@multitenant/ui";

export type Dashboard = Schemas["DashboardResource"];
export type Currency = Money["currency"];

export const dashboardRanges = [7, 30, 90] as const;
export type DashboardRange = (typeof dashboardRanges)[number];
export const DEFAULT_RANGE: DashboardRange = 30;

export interface DailyPoint {
  date: string;
  amount: number;
  orders: number;
}

export interface StatusRow {
  status: OrderStatus;
  count: number;
  share: number;
}

export function parseRange(params: URLSearchParams): DashboardRange {
  const days = Number(params.get("dni"));

  return dashboardRanges.find((range) => range === days) ?? DEFAULT_RANGE;
}

export function rangeHref(params: URLSearchParams, range: DashboardRange): string {
  const next = new URLSearchParams(params);

  if (range === DEFAULT_RANGE) {
    next.delete("dni");
  } else {
    next.set("dni", String(range));
  }

  const query = next.toString();

  return query === "" ? "?" : `?${query}`;
}

export function chartCurrency(dashboard: Pick<Dashboard, "sales">): Currency {
  return dashboard.sales[0]?.currency ?? "PLN";
}

export function dailySeries(daily: Dashboard["daily"], currency: Currency): DailyPoint[] {
  return daily.map((day) => ({
    date: day.date,
    amount: day.revenue.find((money) => money.currency === currency)?.amount ?? 0,
    orders: day.orders_count,
  }));
}

export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) {
    return [0];
  }

  const rough = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((value) => value >= rough) ??
    10 * magnitude;
  const top = Math.ceil(max / step) * step;

  return Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
}

export function labelEvery(points: number): number {
  if (points <= 10) {
    return 1;
  }

  return points <= 31 ? 5 : 15;
}

export function statusRows(byStatus: Dashboard["orders_by_status"]): StatusRow[] {
  const total = orderStatuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0);

  return orderStatuses.map((status) => {
    const count = byStatus[status] ?? 0;

    return { status, count, share: total === 0 ? 0 : count / total };
  });
}

export function parseDay(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

export function formatAxisMoney(
  major: number,
  currency: Currency,
  locale: string,
  step = 1,
): string {
  const compact = major >= 10_000;
  const fractionDigits = compact ? 1 : step < 1 ? 2 : 0;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    minimumFractionDigits: compact ? 0 : fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(major);
}

export function formatDay(date: string, locale: string, withWeekday = false): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(withWeekday ? { weekday: "short" } : {}),
    timeZone: "UTC",
  }).format(parseDay(date));
}

export function formatPeriod(from: string, to: string, locale: string): string {
  const day = (date: string, withYear: boolean) =>
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    }).format(parseDay(date));

  return `${day(from, from.slice(0, 4) !== to.slice(0, 4))} – ${day(to, true)}`;
}
