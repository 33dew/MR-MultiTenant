import type { OrderStatus } from "@multitenant/ui";

export type TimelineState = "done" | "current" | "upcoming";

export interface TimelineStep {
  status: OrderStatus;
  state: TimelineState;
  date: string | null;
}

const lifecycle: readonly OrderStatus[] = ["pending", "paid", "processing", "shipped", "completed"];

export function orderTimeline(order: {
  status: OrderStatus;
  placed_at: string;
  paid_at: string | null;
}): TimelineStep[] {
  const date = (status: OrderStatus) =>
    status === "pending" ? order.placed_at : status === "paid" ? order.paid_at : null;

  if (order.status === "cancelled") {
    const reached = order.paid_at === null ? lifecycle.slice(0, 1) : lifecycle.slice(0, 2);

    return [
      ...reached.map((status) => ({ status, state: "done" as const, date: date(status) })),
      { status: "cancelled", state: "current", date: null },
    ];
  }

  const current = lifecycle.indexOf(order.status);

  return lifecycle.map((status, index) => ({
    status,
    state: index < current ? "done" : index === current ? "current" : "upcoming",
    date: index <= current ? date(status) : null,
  }));
}
