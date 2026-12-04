import { type OrderStatus, OrderStatusBadge } from "@multitenant/ui";
import { Link } from "react-router";

import type { StatusRow } from "./dashboard-data";

const barColors: Record<OrderStatus, string> = {
  pending: "bg-warn",
  paid: "bg-info",
  processing: "bg-accent-text",
  shipped: "bg-ink-2",
  completed: "bg-ok",
  cancelled: "bg-err",
};

export function StatusBreakdown({ rows, locale }: { rows: readonly StatusRow[]; locale: string }) {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <>
      <div aria-hidden="true" className="flex h-2.5 gap-0.5 bg-sunk">
        {total > 0 &&
          rows
            .filter((row) => row.count > 0)
            .map((row) => (
              <span
                key={row.status}
                className={barColors[row.status]}
                style={{ flexGrow: row.count }}
              />
            ))}
      </div>
      <table className="w-full border-collapse">
        <caption className="sr-only">Zamówienia według statusu</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.status} className="border-b border-line last:border-0">
              <th scope="row" className="h-8.5 text-left font-normal">
                <Link to={`/orders?status=${row.status}`} className="no-underline">
                  <OrderStatusBadge status={row.status} />
                </Link>
              </th>
              <td className="text-right tabular-nums">
                {row.status === "paid" ? <strong>{row.count}</strong> : row.count}
                {row.status === "paid" && <span className="text-ink-3"> do realizacji</span>}
                <span className="ml-2 inline-block min-w-9 text-xs text-ink-3">
                  {percent.format(row.share)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
