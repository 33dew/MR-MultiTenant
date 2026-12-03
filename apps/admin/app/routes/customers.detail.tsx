import { unwrap } from "@multitenant/api-client";
import {
  Badge,
  buttonClassName,
  Card,
  CardTitle,
  formatMoney,
  OrderStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link } from "react-router";

import { BackLink } from "~/components/back-link";
import { PageHeader } from "~/components/page-header";
import { adminOf, notFound, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { addressLines, formatDateTime } from "~/lib/format";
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

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-mute">{label}</dt>
      <dd className="text-body-sm text-ink">{children}</dd>
    </div>
  );
}

export default function CustomerDetail({ loaderData }: Route.ComponentProps) {
  const { customer, storeName } = loaderData;
  const orders = customer.orders ?? [];
  const addresses = customer.addresses ?? [];
  const allOrders = `/orders?${new URLSearchParams({ klient: String(customer.id) })}`;

  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/customers">Klienci</BackLink>
      <PageHeader
        title={`${customer.first_name} ${customer.last_name}`}
        description={customer.email}
        actions={
          (customer.orders_count ?? 0) > 0 ? (
            <Link to={allOrders} className={buttonClassName({ variant: "secondary" })}>
              Wszystkie zamówienia ({customer.orders_count})
            </Link>
          ) : undefined
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Card padding="lg" className="flex flex-col gap-4">
          <CardTitle>
            Ostatnie zamówienia{storeName === null ? "" : ` w sklepie „${storeName}”`}
          </CardTitle>
          {orders.length === 0 ? (
            <p className="text-body-sm text-ink-mute">Klient nie złożył jeszcze zamówień.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Numer</TableHeaderCell>
                  <TableHeaderCell>Data</TableHeaderCell>
                  {storeName === null && <TableHeaderCell>Sklep</TableHeaderCell>}
                  <TableHeaderCell>Status</TableHeaderCell>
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
                      <TableCell className="text-ink-secondary">
                        {order.store?.name ?? "—"}
                      </TableCell>
                    )}
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell numeric>{formatMoney(order.total, ADMIN_LOCALE)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle>Dane</CardTitle>
            <dl className="flex flex-col gap-3">
              <Detail label="Telefon">{customer.phone ?? "—"}</Detail>
              <Detail label="Sklep rejestracji">{customer.registered_store?.name ?? "—"}</Detail>
              <Detail label="Konto od">{formatDateTime(customer.created_at)}</Detail>
              <Detail label="Zamówienia">{customer.orders_count ?? 0}</Detail>
            </dl>
          </Card>
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle>Adresy</CardTitle>
            {addresses.length === 0 ? (
              <p className="text-body-sm text-ink-mute">Brak zapisanych adresów.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {addresses.map((address) => (
                  <li key={address.id} className="flex items-start justify-between gap-3">
                    <address className="flex flex-col text-body-sm text-ink-secondary not-italic">
                      {addressLines(address).map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </address>
                    {address.is_default && <Badge tone="accent">Domyślny</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
