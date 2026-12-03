import {
  Badge,
  Button,
  buttonClassName,
  formatMoney,
  Input,
  Select,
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
import { ADMIN_LOCALE, productStatuses } from "~/lib/admin-data";
import { parseProductFilters } from "~/lib/list-params";
import { pageTitle } from "~/navigation";
import { availabilityLabel } from "~/products/availability";
import { listProducts } from "~/products/products.server";

import type { Route } from "./+types/products";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);
  const filters = parseProductFilters(url.searchParams);
  const products = await orRouteError(listProducts(api, filters, request.signal));

  return { filters, products: products.data, meta: products.meta, storeName: store?.name ?? null };
}

export function meta() {
  return [{ title: pageTitle("Produkty") }];
}

export default function Products({ loaderData }: Route.ComponentProps) {
  const { filters, products, meta, storeName } = loaderData;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Produkty"
        description={
          storeName === null
            ? "Katalog wspólny dla wszystkich sklepów."
            : `Produkty przypisane do sklepu „${storeName}”.`
        }
        actions={
          <Link to="/products/new" className={buttonClassName()}>
            Nowy produkt
          </Link>
        }
      />

      <Form method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label htmlFor="product-search" className="sr-only">
          Szukaj po nazwie lub SKU
        </label>
        <Input
          id="product-search"
          type="search"
          name="q"
          defaultValue={filters.search}
          placeholder="Szukaj po nazwie lub SKU"
          className="sm:max-w-sm"
        />
        <label htmlFor="product-status" className="sr-only">
          Status
        </label>
        <Select
          id="product-status"
          name="status"
          defaultValue={filters.status ?? ""}
          className="sm:w-48"
        >
          <option value="">Wszystkie statusy</option>
          {productStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filtruj
        </Button>
      </Form>

      {products.length === 0 ? (
        <p className="rounded-lg border border-hairline bg-canvas-soft p-6 text-body text-ink-mute">
          Brak produktów spełniających kryteria.
        </p>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Produkt</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell numeric>Cena</TableHeaderCell>
              <TableHeaderCell>Stan</TableHeaderCell>
              <TableHeaderCell>Sklepy</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((product) => {
              const status = productStatuses.find((item) => item.value === product.status);
              const [image] = product.images ?? [];

              return (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="size-10 shrink-0 overflow-hidden rounded-md border border-hairline bg-canvas-soft">
                        {image !== undefined && (
                          <img src={image.url} alt="" className="size-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/products/${product.id}`}
                          className="font-medium text-ink underline-offset-4 hover:text-accent-text hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="text-caption text-ink-mute">{product.sku}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge tone={status?.tone ?? "neutral"}>
                      {status?.label ?? product.status}
                    </Badge>
                  </TableCell>
                  <TableCell numeric>
                    {product.price === null ? "—" : formatMoney(product.price, ADMIN_LOCALE)}
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums">
                      {availabilityLabel(product.availability, product.stock_quantity)}
                    </span>
                  </TableCell>
                  <TableCell className="text-ink-secondary">
                    {(product.stores ?? []).map((store) => store.name).join(", ") || "—"}
                  </TableCell>
                </TableRow>
              );
            })}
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
