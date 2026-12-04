import { unwrap } from "@multitenant/api-client";
import {
  buttonClassName,
  EmptyState,
  Input,
  SearchIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Form, Link, Outlet, useLocation, useParams } from "react-router";

import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader } from "~/components/page-header";
import { StoreDot } from "~/components/store-dot";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { section } from "~/lib/crumbs";
import { formatDate } from "~/lib/format";
import { ADMIN_PAGE_SIZE, parseCustomerFilters } from "~/lib/list-params";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/customers";

export const handle = section("Klienci", "/customers");

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const filters = parseCustomerFilters(url.searchParams);
  const customers = await orRouteError(
    unwrap(
      api.GET("/v1/admin/customers", {
        params: {
          query: {
            search: filters.search === "" ? undefined : filters.search,
            page: filters.page,
            per_page: ADMIN_PAGE_SIZE,
          },
        },
        signal: request.signal,
      }),
    ),
  );

  return {
    filters,
    customers: customers.data,
    meta: customers.meta,
    storeName: store?.name ?? null,
    themes: Object.fromEntries(stores.map(({ id, theme }) => [id, theme])),
  };
}

export function meta() {
  return [{ title: pageTitle("Klienci") }];
}

export default function Customers({ loaderData }: Route.ComponentProps) {
  const { filters, customers, meta, storeName, themes } = loaderData;
  const location = useLocation();
  const params = useParams();
  const selectedId = params.id === undefined ? null : Number(params.id);

  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="flex min-w-0 flex-[3_1_37rem] flex-col gap-3">
        <PageHeader
          title="Klienci"
          count={<span className="mono">{meta.total}</span>}
          description={
            storeName === null
              ? "Jedno konto klienta działa we wszystkich sklepach."
              : `Klienci, którzy zamawiali w sklepie „${storeName}” albo się w nim zarejestrowali.`
          }
        />

        <Form method="get" role="search" className="flex flex-wrap gap-2">
          <span className="relative min-w-0 flex-[1_1_16rem]">
            <label htmlFor="customer-search" className="sr-only">
              Szukaj po e-mailu, imieniu lub nazwisku
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
            />
            <Input
              id="customer-search"
              type="search"
              name="q"
              maxLength={100}
              defaultValue={filters.search}
              placeholder="Imię, nazwisko lub e-mail"
              className="pl-8"
            />
          </span>
          <button type="submit" className={buttonClassName({ variant: "secondary", size: "sm" })}>
            Szukaj
          </button>
        </Form>

        {customers.length === 0 ? (
          <EmptyState
            eyebrow="0 wyników"
            title={
              filters.search === ""
                ? "Nie ma jeszcze klientów."
                : "Brak klientów spełniających kryteria."
            }
          />
        ) : (
          <div className="border border-line bg-surface">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Klient</TableHeaderCell>
                  <TableHeaderCell>Sklep rejestracji</TableHeaderCell>
                  <TableHeaderCell numeric>Zamówienia</TableHeaderCell>
                  <TableHeaderCell>Konto od</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {customers.map((customer) => {
                  const selected = customer.id === selectedId;
                  const registered = customer.registered_store;
                  const theme = registered == null ? undefined : themes[registered.id];

                  return (
                    <TableRow key={customer.id} className={selected ? "bg-sunk" : undefined}>
                      <TableCell className="py-1.5">
                        <span className="flex flex-col leading-tight">
                          <Link
                            to={`/customers/${customer.id}${location.search}`}
                            aria-current={selected ? "page" : undefined}
                            preventScrollReset
                            className="font-medium no-underline hover:underline aria-[current=page]:font-[650]"
                          >
                            {customer.first_name} {customer.last_name}
                          </Link>
                          <span className="text-xs text-ink-3">{customer.email}</span>
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {registered == null ? (
                          <span className="text-ink-3">—</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            {theme !== undefined && <StoreDot theme={theme} />}
                            {registered.name}
                          </span>
                        )}
                      </TableCell>
                      <TableCell numeric>{customer.orders_count ?? 0}</TableCell>
                      <TableCell className="text-ink-2 tabular-nums">
                        {formatDate(customer.created_at)}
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
      </section>

      <div className="flex min-w-0 flex-[2_1_22rem] flex-col">
        {selectedId === null ? (
          <p className="border border-dashed border-line-strong p-6 text-ink-2">
            Wybierz klienta z listy, aby zobaczyć jego zamówienia i adresy.
          </p>
        ) : (
          <Outlet />
        )}
      </div>
    </div>
  );
}
