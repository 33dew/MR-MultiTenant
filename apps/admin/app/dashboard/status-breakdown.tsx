import { OrderStatusBadge, orderStatusLabel } from "@multitenant/ui";
import { Link } from "react-router";

import type { StatusRow } from "./dashboard-data";

export function StatusBreakdown({ rows, locale }: { rows: readonly StatusRow[]; locale: string }) {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.status}>
          <Link
            to={`/orders?status=${row.status}`}
            aria-label={`${orderStatusLabel(row.status)}: ${row.count} (${percent.format(row.share)}). Pokaż zamówienia.`}
            className="grid grid-cols-[9.5rem_1fr_auto] items-center gap-3 rounded-md px-1 py-1 hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-accent"
          >
            <OrderStatusBadge status={row.status} className="justify-self-start" />
            <span className="h-2 rounded-full bg-canvas-soft">
              <span
                className="block h-2 rounded-full bg-chart-series"
                style={{ width: row.count === 0 ? 0 : `${Math.max(2, (row.count / max) * 100)}%` }}
              />
            </span>
            <span className="min-w-16 text-right text-body-sm text-ink tabular-nums">
              {row.count}{" "}
              <span className="text-caption text-ink-mute">{percent.format(row.share)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
