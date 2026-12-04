import type { BadgeMark, BadgeTone } from "./components/badge";

export const orderStatuses = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

const details: Record<OrderStatus, { label: string; tone: BadgeTone; mark: BadgeMark }> = {
  pending: { label: "Oczekuje na płatność", tone: "warning", mark: "hollow" },
  paid: { label: "Opłacone", tone: "info", mark: "dot" },
  processing: { label: "W realizacji", tone: "accent", mark: "half" },
  shipped: { label: "Wysłane", tone: "neutral", mark: "square" },
  completed: { label: "Zrealizowane", tone: "success", mark: "dot" },
  cancelled: { label: "Anulowane", tone: "danger", mark: "none" },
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

export function orderStatusMark(status: OrderStatus): BadgeMark {
  return details[status].mark;
}
