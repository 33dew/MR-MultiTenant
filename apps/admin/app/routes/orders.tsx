import {
  Button,
  formatMoney,
  Input,
  OrderStatusBadge,
  orderStatuses,
  orderStatusLabel,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Form, Link, useLocation } from "react-router";

import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader } from "~/components/page-header";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { formatDateTime } from "~/lib/format";
import { pageTitle } from "~/navigation";
import { hasOrderFilters, parseOrderFilters, SEARCH_MAX_LENGTH } from "~/orders/order-filters";
import { listOrders } from "~/orders/orders.server";

import type { Route } from "./+types/orders";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);
  const filters = parseOrderFilters(url.searchParams);
  const orders = await orRouteError(listOrders(api, filters, request.signal));

  return { filters, orders: orders.data, meta: orders.meta, storeName: store?.name ?? null };
}

export function meta() {
  return [{ title: pageTitle("Zamówienia") }];
}

export default function Orders({ loaderData }: Route.ComponentProps) {
  const { filters, orders, meta, storeName } = loaderData;
  const filtered = hasOrderFilters(filters);
  const location = useLocation();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Zamówienia"
        description={
          storeName === null
            ? "Zamówienia ze wszystkich sklepów, od najnowszych."
            : `Zamówienia ze sklepu „${storeName}”, od najnowszych.`
        }
      />

      <Form
        key={location.search}
        method="get"
        role="search"
        className="flex flex-col gap-3 lg:flex-row lg:items-end"
      >
        {filters.customerId !== null && (
          <input type="hidden" name="klient" value={filters.customerId} />
        )}
        <div className="flex flex-col gap-1.5 lg:max-w-xs lg:flex-1">
          <label htmlFor="order-search" className="text-caption text-ink-mute">
            Numer lub e-mail
          </label>
          <Input
            id="order-search"
            type="search"
            name="q"
            maxLength={SEARCH_MAX_LENGTH}
            defaultValue={filters.search}
            placeholder="np. AUTO-2026-000042"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order-status" className="text-caption text-ink-mute">
            Status
          </label>
          <Select
            id="order-status"
            name="status"
            defaultValue={filters.status ?? ""}
            className="lg:w-52"
          >
            <option value="">Wszystkie statusy</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {orderStatusLabel(status)}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="order-from" className="text-caption text-ink-mute">
              Od
            </label>
            <Input id="order-from" type="date" name="od" defaultValue={filters.dateFrom ?? ""} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="order-to" className="text-caption text-ink-mute">
              Do
            </label>
            <Input id="order-to" type="date" name="do" defaultValue={filters.dateTo ?? ""} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary">
            Filtruj
          </Button>
          {filtered && (
            <Link
              to="/orders"
              className="inline-flex h-10 items-center px-3 text-body-sm text-ink-mute underline-offset-4 hover:text-ink hover:underline"
            >
              Wyczyść
            </Link>
          )}
        </div>
      </Form>

      {filters.customerId !== null && (
        <p className="text-body-sm text-ink-mute">
          Tylko zamówienia klienta{" "}
          <Link
            to={`/customers/${filters.customerId}`}
            className="text-accent-text underline-offset-4 hover:underline"
          >
            #{filters.customerId}
          </Link>
          .
        </p>
      )}

      {orders.length === 0 ? (
        <p className="rounded-lg border border-hairline bg-canvas-soft p-6 text-body text-ink-mute">
          {filtered ? "Brak zamówień spełniających kryteria." : "Nie ma jeszcze żadnych zamówień."}
        </p>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Numer</TableHeaderCell>
              <TableHeaderCell>Data</TableHeaderCell>
              {storeName === null && <TableHeaderCell>Sklep</TableHeaderCell>}
              <TableHeaderCell>Klient</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell numeric>Pozycje</TableHeaderCell>
              <TableHeaderCell numeric>Wartość</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Link
                    to={`/orders/${order.id}`}
                    className="font-medium text-ink tabular-nums underline-offset-4 hover:text-accent-text hover:underline"
                  >
                    {order.number}
                  </Link>
                </TableCell>
                <TableCell className="whitespace-nowrap text-ink-secondary">
                  {formatDateTime(order.placed_at)}
                </TableCell>
                {storeName === null && (
                  <TableCell className="text-ink-secondary">{order.store?.name ?? "—"}</TableCell>
                )}
                <TableCell>
                  <span className="block text-ink">{order.customer?.name ?? "Gość"}</span>
                  <span className="text-caption text-ink-mute">{order.email}</span>
                </TableCell>
                <TableCell>
                  <OrderStatusBadge status={order.status} />
                </TableCell>
                <TableCell numeric>{order.items_count ?? "—"}</TableCell>
                <TableCell numeric>{formatMoney(order.total, ADMIN_LOCALE)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <AdminPagination
        current={meta.current_page}
        last={meta.last_page}
        total={meta.total}
        from={meta.from}
        to={meta.to}
      />
    </div>
  );
}
