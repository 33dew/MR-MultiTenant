import { describe, expect, it } from "vitest";

import {
  chartCurrency,
  dailySeries,
  formatAxisMoney,
  formatPeriod,
  labelEvery,
  niceTicks,
  parseRange,
  rangeHref,
  statusRows,
} from "./dashboard-data";

describe("range", () => {
  it("accepts only the offered ranges and defaults to 30 days", () => {
    expect(parseRange(new URLSearchParams("dni=7"))).toBe(7);
    expect(parseRange(new URLSearchParams("dni=90"))).toBe(90);
    expect(parseRange(new URLSearchParams("dni=365"))).toBe(30);
    expect(parseRange(new URLSearchParams())).toBe(30);
  });

  it("keeps other parameters and drops the default from the URL", () => {
    expect(rangeHref(new URLSearchParams("x=1"), 7)).toBe("?x=1&dni=7");
    expect(rangeHref(new URLSearchParams("dni=7"), 30)).toBe("?");
  });
});

describe("dailySeries", () => {
  it("reads the revenue in the chart currency and treats a missing one as zero", () => {
    const daily = [
      {
        date: "2026-12-01",
        orders_count: 2,
        revenue: [{ amount: 1500, currency: "PLN" as const }],
      },
      { date: "2026-12-02", orders_count: 0, revenue: [] },
    ];

    expect(dailySeries(daily, "PLN")).toEqual([
      { date: "2026-12-01", amount: 1500, orders: 2 },
      { date: "2026-12-02", amount: 0, orders: 0 },
    ]);
  });

  it("charts the first currency with sales, PLN when there are none", () => {
    expect(chartCurrency({ sales: [] })).toBe("PLN");
  });
});

describe("niceTicks", () => {
  it.each([
    [0, [0]],
    [3017.87, [0, 1000, 2000, 3000, 4000]],
    [95, [0, 25, 50, 75, 100]],
    [1, [0, 0.25, 0.5, 0.75, 1]],
  ])("splits %d into round steps", (max, ticks) => {
    expect(niceTicks(max)).toEqual(ticks);
  });

  it("always covers the maximum", () => {
    for (const max of [7, 123, 4567, 89_012]) {
      expect(niceTicks(max).at(-1)).toBeGreaterThanOrEqual(max);
    }
  });
});

describe("labels", () => {
  it("thins the day labels for longer ranges", () => {
    expect(labelEvery(7)).toBe(1);
    expect(labelEvery(30)).toBe(5);
    expect(labelEvery(90)).toBe(15);
  });

  it("formats axis money in full below ten thousand and compact above", () => {
    expect(formatAxisMoney(2000, "PLN", "pl").replace(/\s/g, " ")).toBe("2000 zł");
    expect(formatAxisMoney(20000, "PLN", "pl").replace(/\s/g, " ")).toMatch(/^20 tys\. zł$/);
  });

  it("shows grosze on an axis whose step is below one złoty", () => {
    expect(formatAxisMoney(0.25, "PLN", "pl", 0.25).replace(/\s/g, " ")).toBe("0,25 zł");
    expect(formatAxisMoney(1, "PLN", "pl", 0.25).replace(/\s/g, " ")).toBe("1,00 zł");
  });
});

describe("statusRows", () => {
  it("lists every status in lifecycle order with its share", () => {
    const rows = statusRows({ shipped: 3, pending: 1 });

    expect(rows.map((row) => row.status)).toEqual([
      "pending",
      "paid",
      "processing",
      "shipped",
      "completed",
      "cancelled",
    ]);
    expect(rows.find((row) => row.status === "shipped")).toEqual({
      status: "shipped",
      count: 3,
      share: 0.75,
    });
  });

  it("does not divide by zero without orders", () => {
    expect(statusRows({}).every((row) => row.share === 0)).toBe(true);
  });
});

describe("formatPeriod", () => {
  it("prints the year once when the range stays within a year", () => {
    expect(formatPeriod("2026-11-03", "2026-12-02", "pl")).toBe("03.11 – 02.12.2026");
  });

  it("prints both years across the new year", () => {
    expect(formatPeriod("2026-12-20", "2027-01-18", "pl")).toBe("20.12.2026 – 18.01.2027");
  });
});
