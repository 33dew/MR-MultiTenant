import type { AvailabilityStatus } from "./components/availability";

export type StockAvailability = "in_stock" | "out_of_stock" | "made_to_order";

export const LOW_STOCK_THRESHOLD = 3;

export interface StockState {
  availability: StockAvailability;
  stockQuantity: number | null;
  leadTimeDays?: number | null;
}

export function daysLabel(days: number): string {
  return days === 1 ? "1 dzień" : `${days} dni`;
}

export function stockStatus({ availability, stockQuantity }: StockState): AvailabilityStatus {
  if (availability === "made_to_order") {
    return "order";
  }

  if (availability === "out_of_stock") {
    return "out";
  }

  return stockQuantity !== null && stockQuantity <= LOW_STOCK_THRESHOLD ? "low" : "in";
}

export function stockLabel(state: StockState): string {
  switch (stockStatus(state)) {
    case "order":
      return state.leadTimeDays === undefined || state.leadTimeDays === null
        ? "Na zamówienie"
        : `Na zamówienie · ${daysLabel(state.leadTimeDays)}`;
    case "out":
      return "Brak";
    case "low":
      return `Zostały ${state.stockQuantity} szt.`;
    default:
      return "W magazynie";
  }
}
