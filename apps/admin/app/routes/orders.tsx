import {
  buttonClassName,
  EmptyState,
  formatMoney,
  Input,
  OrderStatusBadge,
  orderStatuses,
  orderStatusLabel,
  SearchIcon,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
} from "@multitenant/ui";
import { Form, Link, useLocation, useSearchParams } from "react-router";

import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader } from "~/components/page-header";
import { StoreDot } from "~/components/store-dot";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { section } from "~/lib/crumbs";
import { formatNumericDateTime } from "~/lib/format";
import { filterHref } from "~/lib/list-params";
import { pageTitle } from "~/navigation";
import { hasOrderFilters, parseOrderFilters, SEARCH_MAX_LENGTH } from "~/orders/order-filters";
import { countOrdersByStatus, listOrders } from "~/orders/orders.server";

import type { Route } from "./+types/orders";

export const handle = section("Zamówienia", "/orders");

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const filters = parseOrderFilters(url.searchParams);
  const [orders, counts] = await orRouteError(
    Promise.all([
      listOrders(api, filters, request.signal),
      countOrdersByStatus(api, filters, request.signal),
    ]),
  );

  return {
    filters,
    orders: orders.data,
    meta: orders.meta,
    counts,
    storeName: store?.name ?? null,
    themes: Object.fromEntries(stores.map(({ id, theme }) => [id, theme])),
  };
}

export function meta() {
  return [{ title: pageTitle("Zamówienia") }];
}

const labelClassName = "text-xs font-semibold";

export default function Orders({ loaderData }: Route.ComponentProps) {
  const { filters, orders, meta, counts, storeName, themes } = loaderData;
  const filtered = hasOrderFilters(filters);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const count = (value: number) => (
    <span className="mono ml-1.5 text-xs font-normal text-ink-3">{value}</span>
  );

  return (
    <>
      <PageHeader
        title="Zamówienia"
        count={<span className="mono">{counts.all}</span>}
        description={
          storeName === null
            ? "Zamówienia ze wszystkich sklepów, od najnowszych."
            : `Zamówienia ze sklepu „${storeName}”, od najnowszych.`
        }
      />

      <Tabs
        label="Status"
        className="-mt-1 overflow-x-auto whitespace-nowrap"
        items={[
          {
            href: filterHref(searchParams, "status", null),
            label: <>Wszystkie{count(counts.all)}</>,
            current: filters.status === null,
          },
          ...orderStatuses.map((status) => ({
            href: filterHref(searchParams, "status", status),
            label: (
              <>
                {orderStatusLabel(status)}
                {count(counts.byStatus[status])}
              </>
            ),
            current: filters.status === status,
          })),
        ]}
      />

      <Form
        key={location.search}
        method="get"
        role="search"
        aria-label="Filtry zamówień"
        className="flex flex-wrap items-end gap-2"
      >
        {filters.customerId !== null && (
          <input type="hidden" name="klient" value={filters.customerId} />
        )}
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1.5">
          <label htmlFor="order-search" className={labelClassName}>
            Numer lub e-mail
          </label>
          <span className="relative">
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
            />
            <Input
              id="order-search"
              type="search"
              name="q"
              maxLength={SEARCH_MAX_LENGTH}
              defaultValue={filters.search}
              placeholder="np. AUTO-2026-000042 lub adres e-mail"
              className="pl-8"
            />
          </span>
        </div>
        <div className="flex w-full flex-col gap-1.5 sm:w-48">
          <label htmlFor="order-status" className={labelClassName}>
            Status
          </label>
          <Select id="order-status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">Wszystkie</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {orderStatusLabel(status)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order-from" className={labelClassName}>
            Od
          </label>
          <Input
            id="order-from"
            type="date"
            name="od"
            defaultValue={filters.dateFrom ?? ""}
            className="w-38 tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="order-to" className={labelClassName}>
            Do
          </label>
          <Input
            id="order-to"
            type="date"
            name="do"
            defaultValue={filters.dateTo ?? ""}
            className="w-38 tabular-nums"
          />
        </div>
        <button type="submit" className={buttonClassName({ variant: "ink", size: "sm" })}>
          Filtruj
        </button>
        {filtered && (
          <Link to="/orders" className={buttonClassName({ variant: "ghost", size: "sm" })}>
            Wyczyść
          </Link>
        )}
      </Form>

      {filters.customerId !== null && (
        <p className="text-ink-2">
          Tylko zamówienia klienta{" "}
          <Link to={`/customers/${filters.customerId}`} className="link text-accent-text">
            #{filters.customerId}
          </Link>
          .
        </p>
      )}

      {orders.length === 0 ? (
        <EmptyState
          eyebrow="0 wyników"
          title={
            filtered ? "Brak zamówień spełniających kryteria." : "Nie ma jeszcze żadnych zamówień."
          }
          actions={
            filtered ? (
              <Link to="/orders" className={buttonClassName({ variant: "secondary", size: "sm" })}>
                Wyczyść filtry
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="border border-line bg-surface">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Numer</TableHeaderCell>
                <TableHeaderCell>Data</TableHeaderCell>
                <TableHeaderCell>Klient</TableHeaderCell>
                {storeName === null && <TableHeaderCell>Sklep</TableHeaderCell>}
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell numeric>Poz.</TableHeaderCell>
                <TableHeaderCell numeric>Kwota</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => {
                const theme =
                  order.store === undefined || order.store === null
                    ? undefined
                    : themes[order.store.id];

                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link to={`/orders/${order.id}`} className="mono link text-xs">
                        {order.number}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-ink-2 tabular-nums">
                      {formatNumericDateTime(order.placed_at)}
                    </TableCell>
                    <TableCell className="py-1.5">
                      <span className="flex flex-col leading-tight">
                        <span>{order.customer?.name ?? "Gość"}</span>
                        <span className="text-xs text-ink-3">{order.email}</span>
                      </span>
                    </TableCell>
                    {storeName === null && (
                      <TableCell className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {theme !== undefined && <StoreDot theme={theme} />}
                          {order.store?.name ?? "—"}
                        </span>
                      </TableCell>
                    )}
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell numeric>{order.items_count ?? "—"}</TableCell>
                    <TableCell numeric className="font-semibold">
                      {formatMoney(order.total, ADMIN_LOCALE)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <AdminPagination
            current={meta.current_page}
            last={meta.last_page}
            total={meta.total}
            from={meta.from}
            to={meta.to}
          />
        </div>
      )}
    </>
  );
}
