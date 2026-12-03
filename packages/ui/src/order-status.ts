import type { BadgeTone } from "./components/badge";

export const orderStatuses = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

const details: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Oczekuje na płatność", tone: "warning" },
  paid: { label: "Opłacone", tone: "info" },
  processing: { label: "W realizacji", tone: "accent" },
  shipped: { label: "Wysłane", tone: "info" },
  completed: { label: "Zrealizowane", tone: "success" },
  cancelled: { label: "Anulowane", tone: "neutral" },
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return orderStatuses.some((status) => status === value);
}

export function orderStatusLabel(status: OrderStatus): string {
  return details[status].label;
}

export function orderStatusTone(status: OrderStatus): BadgeTone {
  return details[status].tone;
}
