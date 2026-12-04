import { describe, expect, it } from "vitest";

import { orderTimeline } from "./order-timeline";

const placed = "2026-12-02T13:32:00Z";
const paid = "2026-12-02T13:35:00Z";

describe("orderTimeline", () => {
  it("marks the steps before the current status as done", () => {
    expect(orderTimeline({ status: "processing", placed_at: placed, paid_at: paid })).toEqual([
      { status: "pending", state: "done", date: placed },
      { status: "paid", state: "done", date: paid },
      { status: "processing", state: "current", date: null },
      { status: "shipped", state: "upcoming", date: null },
      { status: "completed", state: "upcoming", date: null },
    ]);
  });

  it("starts at pending for a new order", () => {
    expect(
      orderTimeline({ status: "pending", placed_at: placed, paid_at: null }).map(
        (step) => step.state,
      ),
    ).toEqual(["current", "upcoming", "upcoming", "upcoming", "upcoming"]);
  });

  it("ends a cancelled order after the last step it reached", () => {
    expect(orderTimeline({ status: "cancelled", placed_at: placed, paid_at: null })).toEqual([
      { status: "pending", state: "done", date: placed },
      { status: "cancelled", state: "current", date: null },
    ]);
    expect(
      orderTimeline({ status: "cancelled", placed_at: placed, paid_at: paid }).map(
        (step) => step.status,
      ),
    ).toEqual(["pending", "paid", "cancelled"]);
  });
});
