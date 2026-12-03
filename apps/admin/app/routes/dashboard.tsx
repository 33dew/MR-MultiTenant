import { unwrap } from "@multitenant/api-client";
import {
  Card,
  CardTitle,
  cx,
  formatMoney,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link, useNavigation, useSearchParams } from "react-router";

import { PageHeader } from "~/components/page-header";
import {
  chartCurrency,
  dailySeries,
  dashboardRanges,
  formatDay,
  parseRange,
  rangeHref,
  statusRows,
} from "~/dashboard/dashboard-data";
import { RevenueChart } from "~/dashboard/revenue-chart";
import { StatTile } from "~/dashboard/stat-tile";
import { StatusBreakdown } from "~/dashboard/status-breakdown";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/dashboard";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = adminOf(context);
  const range = parseRange(url.searchParams);
  const { data: dashboard } = await orRouteError(
    unwrap(
      api.GET("/v1/admin/dashboard", {
        params: { query: { days: range } },
        signal: request.signal,
      }),
    ),
  );

  return { dashboard, range, storeName: store?.name ?? null };
}

export function meta() {
  return [{ title: pageTitle("Dashboard") }];
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { dashboard, range, storeName } = loaderData;
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const reloading = navigation.state === "loading" && navigation.location.pathname === "/";
  const currency = chartCurrency(dashboard);
  const points = dailySeries(dashboard.daily, currency);
  const money = (amount: number, code = currency) =>
    formatMoney({ amount, currency: code }, ADMIN_LOCALE);
  const sales = dashboard.sales.length > 0 ? dashboard.sales : null;
  const period = `${formatDay(dashboard.from, ADMIN_LOCALE)} – ${formatDay(dashboard.to, ADMIN_LOCALE)}`;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Dashboard"
        description={
          storeName === null ? `Wszystkie sklepy, ${period}.` : `Sklep „${storeName}”, ${period}.`
        }
      />
      <nav aria-label="Zakres dni" className="flex flex-wrap gap-2">
        {dashboardRanges.map((option) => (
          <Link
            key={option}
            to={rangeHref(searchParams, option)}
            aria-current={option === range ? "page" : undefined}
            preventScrollReset
            className={cx(
              "inline-flex h-8 items-center rounded-full px-3.5 text-body-sm",
              option === range
                ? "bg-surface-inverse text-ink-inverse"
                : "border border-hairline text-ink-secondary hover:bg-canvas-soft",
            )}
          >
            Ostatnie {option} dni
          </Link>
        ))}
      </nav>
      <div
        className={cx("flex flex-col gap-8 transition-opacity", reloading && "opacity-60")}
        aria-busy={reloading}
      >
        <section aria-label="Podsumowanie" className="grid gap-4 sm:grid-cols-3">
          <StatTile
            label="Przychód"
            value={
              sales === null
                ? money(0)
                : sales.map((row) => money(row.revenue.amount, row.currency)).join(" · ")
            }
            detail="Zamówienia opłacone, w realizacji, wysłane i zrealizowane"
          />
          <StatTile
            label="Zamówienia"
            value={dashboard.orders_count.toLocaleString(ADMIN_LOCALE)}
            detail={`W tym ${sales === null ? 0 : sales.reduce((sum, row) => sum + row.orders_count, 0)} liczonych do przychodu`}
          />
          <StatTile
            label="Średnia wartość zamówienia"
            value={
              sales === null
                ? "—"
                : sales
                    .map((row) => money(row.average_order_value.amount, row.currency))
                    .join(" · ")
            }
            detail="Przychód podzielony przez liczbę tych zamówień"
          />
        </section>
        <Card padding="lg" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle>Przychód dzienny</CardTitle>
            <p className="text-body-sm text-ink-mute">
              {currency}, ostatnie {range} dni. Najedź na słupek albo użyj strzałek, aby zobaczyć
              dzień.
            </p>
          </div>
          <RevenueChart points={points} currency={currency} locale={ADMIN_LOCALE} />
          <details className="group">
            <summary className="cursor-pointer text-body-sm text-accent-text underline-offset-4 hover:underline">
              Pokaż dane w tabeli
            </summary>
            <div className="mt-4 max-h-80 overflow-y-auto">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Dzień</TableHeaderCell>
                    <TableHeaderCell numeric>Zamówienia</TableHeaderCell>
                    <TableHeaderCell numeric>Przychód</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {points.map((point) => (
                    <TableRow key={point.date}>
                      <TableCell>{formatDay(point.date, ADMIN_LOCALE, true)}</TableCell>
                      <TableCell numeric>{point.orders}</TableCell>
                      <TableCell numeric>{money(point.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </details>
        </Card>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle>Zamówienia według statusu</CardTitle>
            <StatusBreakdown rows={statusRows(dashboard.orders_by_status)} locale={ADMIN_LOCALE} />
          </Card>
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle>Najlepiej sprzedające się produkty</CardTitle>
            {dashboard.top_products.length === 0 ? (
              <p className="text-body-sm text-ink-mute">Brak sprzedaży w tym okresie.</p>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Produkt</TableHeaderCell>
                    <TableHeaderCell numeric>Sztuk</TableHeaderCell>
                    <TableHeaderCell numeric>Przychód</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dashboard.top_products.map((product) => (
                    <TableRow key={product.product_id}>
                      <TableCell>
                        <Link
                          to={`/products/${product.product_id}`}
                          className="font-medium text-ink underline-offset-4 hover:text-accent-text hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="text-caption text-ink-mute">{product.sku}</p>
                      </TableCell>
                      <TableCell numeric>{product.quantity}</TableCell>
                      <TableCell numeric>{formatMoney(product.revenue, ADMIN_LOCALE)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
