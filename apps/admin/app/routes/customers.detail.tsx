import { unwrap } from "@multitenant/api-client";
import {
  Badge,
  formatMoney,
  OrderStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@multitenant/ui";
import { Link } from "react-router";

import { adminOf, notFound, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { crumbs } from "~/lib/crumbs";
import { addressLines, formatDate, initials } from "~/lib/format";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/customers.detail";

function customerId(value: string): number {
  return /^[1-9]\d{0,9}$/.test(value) ? Number(value) : notFound();
}

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);
  const { data: customer } = await orRouteError(
    unwrap(
      api.GET("/v1/admin/customers/{customer}", {
        params: { path: { customer: customerId(params.id) } },
        signal: request.signal,
      }),
    ),
  );

  return { customer, storeName: store?.name ?? null };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ customer }) => [
  { label: `${customer.first_name} ${customer.last_name}` },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: pageTitle(
        loaderData === undefined
          ? "Klient"
          : `${loaderData.customer.first_name} ${loaderData.customer.last_name}`,
      ),
    },
  ];
}

const RECENT_ORDERS = 5;

export default function CustomerDetail({ loaderData }: Route.ComponentProps) {
  const { customer, storeName } = loaderData;
  const orders = (customer.orders ?? []).slice(0, RECENT_ORDERS);
  const addresses = customer.addresses ?? [];
  const name = `${customer.first_name} ${customer.last_name}`;
  const allOrders = `/orders?${new URLSearchParams({ klient: String(customer.id) })}`;

  return (
    <aside aria-labelledby="customer-name" className="flex flex-col border border-line bg-surface">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunk font-bold"
        >
          {initials(name, customer.email)}
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 id="customer-name" className="text-base font-[650]">
            {name}
          </h2>
          <span className="truncate text-ink-2">
            {customer.email}
            {customer.phone === null ? "" : ` · ${customer.phone}`}
          </span>
        </div>
      </div>
      <dl className="grid grid-cols-3 border-b border-line">
        <div className="px-4 py-3">
          <dt className="text-xs text-ink-2">Zamówienia</dt>
          <dd className="text-lg font-[650] tabular-nums">{customer.orders_count ?? 0}</dd>
        </div>
        <div className="min-w-0 border-l border-line px-4 py-3">
          <dt className="text-xs text-ink-2">Rejestracja</dt>
          <dd className="truncate text-lg font-[650]">{customer.registered_store?.name ?? "—"}</dd>
        </div>
        <div className="border-l border-line px-4 py-3">
          <dt className="text-xs text-ink-2">Konto od</dt>
          <dd className="text-lg font-[650] tabular-nums">{formatDate(customer.created_at)}</dd>
        </div>
      </dl>
      <section
        aria-labelledby="customer-orders"
        className="flex flex-col gap-2 border-b border-line px-4 py-3.5"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="customer-orders" className="eyebrow text-[0.6875rem] text-ink-3">
            Ostatnie zamówienia{storeName === null ? "" : ` · ${storeName}`}
          </h3>
          {(customer.orders_count ?? 0) > 0 && (
            <Link to={allOrders} className="link text-xs text-accent-text">
              Wszystkie ({customer.orders_count})
            </Link>
          )}
        </div>
        {orders.length === 0 ? (
          <p className="text-ink-2">Klient nie złożył jeszcze zamówień.</p>
        ) : (
          <Table>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="px-0 whitespace-nowrap">
                    <Link to={`/orders/${order.id}`} className="mono link text-xs">
                      {order.number}
                    </Link>
                  </TableCell>
                  <TableCell className="text-ink-2 tabular-nums">
                    {formatDate(order.placed_at)}
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                  <TableCell numeric className="pr-0">
                    {formatMoney(order.total, ADMIN_LOCALE)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <section aria-labelledby="customer-addresses" className="flex flex-col gap-2 px-4 py-3.5">
        <h3 id="customer-addresses" className="eyebrow text-[0.6875rem] text-ink-3">
          Adresy
        </h3>
        {addresses.length === 0 ? (
          <p className="text-ink-2">Brak zapisanych adresów.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {addresses.map((address) => (
              <li key={address.id} className="flex items-start justify-between gap-3">
                <address className="flex flex-col not-italic">
                  {addressLines(address).map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </address>
                {address.is_default && (
                  <Badge tone="neutral" mark="none">
                    domyślny
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
