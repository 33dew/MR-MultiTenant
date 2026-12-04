import type { Schemas } from "@multitenant/api-client";
import {
  OrderStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link } from "react-router";

import { accountOrderHref, formatDateTime } from "~/orders/orders";
import { useStorefront } from "~/store/use-storefront";

import { Price } from "./price";

type OrderSummary = Pick<Schemas["OrderResource"], "number" | "status" | "total" | "placed_at">;

export function OrdersTable({ orders }: { orders: readonly OrderSummary[] }) {
  const store = useStorefront();

  return (
    <Table className="text-sm">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Numer</TableHeaderCell>
          <TableHeaderCell className="max-sm:hidden">Data</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell numeric>Kwota</TableHeaderCell>
          <TableHeaderCell>
            <span className="sr-only">Akcje</span>
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.number}>
            <TableCell className="mono">{order.number}</TableCell>
            <TableCell className="tabular-nums max-sm:hidden">
              {formatDateTime(order.placed_at, store.locale)}
            </TableCell>
            <TableCell>
              <OrderStatusBadge status={order.status} />
            </TableCell>
            <TableCell numeric>
              <Price money={order.total} className="font-semibold" />
            </TableCell>
            <TableCell numeric>
              <Link to={accountOrderHref(order.number)} className="link">
                Szczegóły<span className="sr-only"> zamówienia {order.number}</span>
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
