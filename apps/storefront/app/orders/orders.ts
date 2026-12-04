import type { OrderStatus } from "@multitenant/ui";

import { ACCOUNT_PATH } from "~/account/paths";

export const ACCOUNT_ORDERS_PATH = `${ACCOUNT_PATH}/zamowienia`;
export const ACCOUNT_ADDRESSES_PATH = `${ACCOUNT_PATH}/adresy`;

export function accountOrderHref(number: string): string {
  return `${ACCOUNT_ORDERS_PATH}/${encodeURIComponent(number)}`;
}

export function formatDateTime(value: string | null, locale: string): string | null {
  if (value === null) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Warsaw",
      }).format(date);
}

export type ProgressState = "done" | "current" | "todo";

export interface ProgressStep {
  label: string;
  state: ProgressState;
  at: string | null;
}

type ProgressStatus = Exclude<OrderStatus, "cancelled">;

const progressSteps: ReadonlyArray<{ status: ProgressStatus; label: string }> = [
  { status: "pending", label: "Złożone" },
  { status: "paid", label: "Opłacone" },
  { status: "processing", label: "W realizacji" },
  { status: "shipped", label: "Wysłane" },
  { status: "completed", label: "Zrealizowane" },
];

export function orderProgress(order: {
  status: OrderStatus;
  placed_at: string;
  paid_at: string | null;
}): ProgressStep[] | null {
  if (order.status === "cancelled") {
    return null;
  }

  const reached = progressSteps.findIndex((step) => step.status === order.status);
  const times: Partial<Record<ProgressStatus, string | null>> = {
    pending: order.placed_at,
    paid: order.paid_at,
  };

  return progressSteps.map((step, index) => ({
    label: step.label,
    state: index < reached ? "done" : index === reached ? "current" : "todo",
    at: index <= reached ? (times[step.status] ?? null) : null,
  }));
}
