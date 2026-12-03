import { unwrap } from "@multitenant/api-client";
import {
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Form, Link } from "react-router";

import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader } from "~/components/page-header";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { formatDateTime } from "~/lib/format";
import { ADMIN_PAGE_SIZE, parseCustomerFilters } from "~/lib/list-params";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/customers";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);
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
  };
}

export function meta() {
  return [{ title: pageTitle("Klienci") }];
}

export default function Customers({ loaderData }: Route.ComponentProps) {
  const { filters, customers, meta, storeName } = loaderData;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Klienci"
        description={
          storeName === null
            ? "Jedno konto klienta działa we wszystkich sklepach."
            : `Klienci, którzy zamawiali w sklepie „${storeName}” albo się w nim zarejestrowali.`
        }
      />

      <Form method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label htmlFor="customer-search" className="sr-only">
          Szukaj po e-mailu, imieniu lub nazwisku
        </label>
        <Input
          id="customer-search"
          type="search"
          name="q"
          maxLength={100}
          defaultValue={filters.search}
          placeholder="Szukaj po e-mailu, imieniu lub nazwisku"
          className="sm:max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Szukaj
        </Button>
      </Form>

      {customers.length === 0 ? (
        <p className="rounded-lg border border-hairline bg-canvas-soft p-6 text-body text-ink-mute">
          {filters.search === ""
            ? "Nie ma jeszcze klientów."
            : "Brak klientów spełniających kryteria."}
        </p>
      ) : (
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
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <Link
                    to={`/customers/${customer.id}`}
                    className="font-medium text-ink underline-offset-4 hover:text-accent-text hover:underline"
                  >
                    {customer.first_name} {customer.last_name}
                  </Link>
                  <p className="text-caption text-ink-mute">{customer.email}</p>
                </TableCell>
                <TableCell className="text-ink-secondary">
                  {customer.registered_store?.name ?? "—"}
                </TableCell>
                <TableCell numeric>{customer.orders_count ?? 0}</TableCell>
                <TableCell className="whitespace-nowrap text-ink-secondary">
                  {formatDateTime(customer.created_at)}
                </TableCell>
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
