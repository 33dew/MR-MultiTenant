import {
  Availability,
  Badge,
  buttonClassName,
  EmptyState,
  formatMoney,
  Input,
  PlusIcon,
  SearchIcon,
  Segmented,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Form, Link, useSearchParams } from "react-router";

import { categoryTree } from "~/categories/categories.server";
import { CategoryTree, CategoryTreeEmpty, StoreTabs } from "~/categories/category-tree";
import { AdminPagination } from "~/components/admin-pagination";
import { PageHeader, pageTitleClassName } from "~/components/page-header";
import { StoreDot } from "~/components/store-dot";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE, productStatuses } from "~/lib/admin-data";
import { section } from "~/lib/crumbs";
import { filterHref, parseProductFilters } from "~/lib/list-params";
import { pageTitle } from "~/navigation";
import { availabilityLabel, availabilityStatus } from "~/products/availability";
import { countProductsByStatus, listProducts } from "~/products/products.server";

import type { Route } from "./+types/products";

export const handle = section("Produkty", "/products");

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store, stores } = adminOf(context);
  const filters = parseProductFilters(url.searchParams);
  const [products, counts, tree] = await orRouteError(
    Promise.all([
      listProducts(api, filters, request.signal),
      countProductsByStatus(api, filters, request.signal),
      store === null ? Promise.resolve(null) : categoryTree(api, store.id, request.signal),
    ]),
  );

  return {
    filters,
    products: products.data,
    meta: products.meta,
    counts,
    tree,
    store: store === null ? null : { id: store.id, name: store.name },
    stores: stores.map(({ id, name, theme }) => ({ id, name, theme })),
  };
}

export function meta() {
  return [{ title: pageTitle("Produkty") }];
}

export default function Products({ loaderData }: Route.ComponentProps) {
  const { filters, products, meta, counts, tree, store, stores } = loaderData;
  const [searchParams] = useSearchParams();
  const themes = new Map(stores.map(({ id, theme }) => [id, theme]));

  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="flex min-w-0 flex-[3_1_40rem] flex-col gap-3">
        <PageHeader
          title="Produkty"
          count={<span className="mono">{counts.all}</span>}
          description={
            store === null
              ? "Katalog wspólny dla wszystkich sklepów."
              : `Produkty przypisane do sklepu „${store.name}”.`
          }
          actions={
            <Link to="/products/new" className={buttonClassName({ size: "sm" })}>
              <PlusIcon size={16} />
              Nowy produkt
            </Link>
          }
        />

        <Form method="get" role="search" className="flex flex-wrap items-center gap-2">
          {filters.status !== null && <input type="hidden" name="status" value={filters.status} />}
          <span className="relative min-w-0 flex-[1_1_15rem]">
            <label htmlFor="product-search" className="sr-only">
              Szukaj po nazwie lub SKU
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
            />
            <Input
              id="product-search"
              type="search"
              name="q"
              defaultValue={filters.search}
              placeholder="Nazwa lub SKU"
              className="pl-8"
            />
          </span>
          <Segmented
            label="Status produktów"
            items={[
              {
                href: filterHref(searchParams, "status", null),
                label: `Wszystkie ${counts.all}`,
                current: filters.status === null,
              },
              ...productStatuses.map((status) => ({
                href: filterHref(searchParams, "status", status.value),
                label: `${status.plural} ${counts.byStatus[status.value]}`,
                current: filters.status === status.value,
              })),
            ]}
          />
          <button type="submit" className={buttonClassName({ variant: "secondary", size: "sm" })}>
            Szukaj
          </button>
        </Form>

        {products.length === 0 ? (
          <EmptyState
            eyebrow="0 wyników"
            title="Brak produktów spełniających kryteria."
            actions={
              <Link
                to="/products"
                className={buttonClassName({ variant: "secondary", size: "sm" })}
              >
                Pokaż wszystkie
              </Link>
            }
          />
        ) : (
          <div className="border border-line bg-surface">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Produkt</TableHeaderCell>
                  <TableHeaderCell>Sklepy</TableHeaderCell>
                  <TableHeaderCell numeric>Cena</TableHeaderCell>
                  <TableHeaderCell>Stan</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => {
                  const status = productStatuses.find((item) => item.value === product.status);
                  const [image] = product.images ?? [];
                  const productStores = product.stores ?? [];

                  return (
                    <TableRow key={product.id}>
                      <TableCell className="py-1.5">
                        <span className="flex items-center gap-2.5">
                          <span className="layers size-7 shrink-0 overflow-hidden rounded-xs bg-sunk">
                            {image !== undefined && (
                              <img src={image.url} alt="" className="size-full object-cover" />
                            )}
                          </span>
                          <span className="flex min-w-0 flex-col leading-tight">
                            <Link
                              to={`/products/${product.id}`}
                              className="truncate font-medium no-underline hover:underline"
                            >
                              {product.name}
                            </Link>
                            <span className="mono text-[0.6875rem] text-ink-3">{product.sku}</span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell>
                        {productStores.length === 0 ? (
                          <span className="text-ink-3">—</span>
                        ) : (
                          <span className="flex items-center gap-1">
                            {productStores.map((item) => {
                              const theme = themes.get(item.id);

                              return theme === undefined ? null : (
                                <span key={item.id} title={item.name} className="inline-flex">
                                  <StoreDot theme={theme} />
                                  <span className="sr-only">{item.name}</span>
                                </span>
                              );
                            })}
                          </span>
                        )}
                      </TableCell>
                      <TableCell numeric>{formatMoney(product.price, ADMIN_LOCALE)}</TableCell>
                      <TableCell>
                        <Availability
                          status={availabilityStatus(product.availability, product.stock_quantity)}
                          className="text-xs font-medium"
                        >
                          {availabilityLabel(product.availability, product.stock_quantity)}
                        </Availability>
                      </TableCell>
                      <TableCell>
                        <Badge tone={status?.tone ?? "neutral"} mark={status?.mark ?? "dot"}>
                          {status?.label ?? product.status}
                        </Badge>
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

      <section
        aria-labelledby="category-tree-title"
        className="flex min-w-0 flex-[2_1_22rem] flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="category-tree-title" className={pageTitleClassName}>
            Kategorie
          </h2>
          <Link to="/categories" className={buttonClassName({ variant: "secondary", size: "sm" })}>
            <PlusIcon size={16} />
            Kategoria
          </Link>
        </div>
        <StoreTabs stores={stores} storeId={store?.id ?? null} label="Drzewo kategorii sklepu" />
        {store === null || tree === null ? (
          <p className="border border-dashed border-line-strong p-4 text-ink-2">
            Kategorie są osobne dla każdego sklepu. Wybierz sklep powyżej.
          </p>
        ) : tree.length === 0 ? (
          <CategoryTreeEmpty />
        ) : (
          <CategoryTree tree={tree} storeName={store.name} />
        )}
        <p className="text-xs text-ink-2">
          Kolejność i zagnieżdżenie zmienisz w edycji kategorii: pola „Kategoria nadrzędna” i
          „Pozycja”.
        </p>
      </section>
    </div>
  );
}
