import { unwrap } from "@multitenant/api-client";
import {
  cx,
  formatMoney,
  Segmented,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { Link, useNavigation, useSearchParams } from "react-router";

import { PageHeader } from "~/components/page-header";
import { Panel } from "~/components/panel";
import {
  chartCurrency,
  dailySeries,
  dashboardRanges,
  formatDay,
  formatPeriod,
  parseRange,
  rangeHref,
  statusRows,
} from "~/dashboard/dashboard-data";
import { RevenueChart } from "~/dashboard/revenue-chart";
import { StatStrip, StatTile } from "~/dashboard/stat-tile";
import { StatusBreakdown } from "~/dashboard/status-breakdown";
import { adminOf, orRouteError } from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { section } from "~/lib/crumbs";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/dashboard";

export const handle = section("Dashboard");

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
  const period = formatPeriod(dashboard.from, dashboard.to, ADMIN_LOCALE);
  const toFulfil = dashboard.orders_by_status.paid ?? 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={storeName === null ? "Wszystkie sklepy" : `Sklep „${storeName}”`}
        actions={
          <>
            <span className="text-xs text-ink-2 tabular-nums">{period}</span>
            <Segmented
              label="Okres"
              items={dashboardRanges.map((option) => ({
                href: rangeHref(searchParams, option),
                label: `${option} dni`,
                current: option === range,
              }))}
            />
          </>
        }
      />
      <div
        className={cx("flex flex-col gap-5 transition-opacity", reloading && "opacity-60")}
        aria-busy={reloading}
      >
        <StatStrip label="Wskaźniki">
          <StatTile
            label="Przychód"
            value={
              sales === null
                ? money(0)
                : sales.map((row) => money(row.revenue.amount, row.currency)).join(" · ")
            }
            detail="opłacone, w realizacji, wysłane i zrealizowane"
          />
          <StatTile
            label="Zamówienia"
            value={dashboard.orders_count.toLocaleString(ADMIN_LOCALE)}
            detail={`${sales === null ? 0 : sales.reduce((sum, row) => sum + row.orders_count, 0)} liczonych do przychodu`}
          />
          <StatTile
            label="Średnia wartość"
            value={
              sales === null
                ? "—"
                : sales
                    .map((row) => money(row.average_order_value.amount, row.currency))
                    .join(" · ")
            }
            detail="przychód / liczba tych zamówień"
          />
          <StatTile
            label="Do realizacji"
            value={toFulfil.toLocaleString(ADMIN_LOCALE)}
            detail={
              <Link to="/orders?status=paid" className="link text-accent-text">
                opłacone, czekają na wysyłkę
              </Link>
            }
          />
        </StatStrip>

        <div className="flex flex-wrap gap-5">
          <Panel
            title="Przychód dzienny"
            titleId="revenue-title"
            className="min-w-0 flex-[2_1_35rem]"
            actions={
              <span className="flex items-center gap-1.5 text-xs text-ink-2">
                <span aria-hidden="true" className="size-2.5 bg-chart-series" />
                brutto, {currency}
              </span>
            }
          >
            <RevenueChart points={points} currency={currency} locale={ADMIN_LOCALE} />
            <table className="sr-only">
              <caption>Przychód dzienny, {range} dni</caption>
              <thead>
                <tr>
                  <th scope="col">Dzień</th>
                  <th scope="col">Zamówienia</th>
                  <th scope="col">Przychód</th>
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.date}>
                    <td>{formatDay(point.date, ADMIN_LOCALE, true)}</td>
                    <td>{point.orders}</td>
                    <td>{money(point.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="Zamówienia wg statusu" titleId="status-title" className="flex-[1_1_20rem]">
            <StatusBreakdown rows={statusRows(dashboard.orders_by_status)} locale={ADMIN_LOCALE} />
          </Panel>
        </div>

        <Panel
          flush
          title="Top 5 produktów"
          titleId="top-title"
          actions={
            <Link to="/products" className="link text-xs text-accent-text">
              Wszystkie produkty
            </Link>
          }
        >
          {dashboard.top_products.length === 0 ? (
            <p className="px-4.5 pb-4 text-ink-2">Brak sprzedaży w tym okresie.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-7">#</TableHeaderCell>
                  <TableHeaderCell>Produkt</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell numeric>Sprzedane</TableHeaderCell>
                  <TableHeaderCell numeric>Przychód</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dashboard.top_products.slice(0, 5).map((product, index) => (
                  <TableRow key={product.product_id} className="last:[&>td]:border-0">
                    <TableCell className="mono text-ink-3">{index + 1}</TableCell>
                    <TableCell>
                      <Link to={`/products/${product.product_id}`} className="link">
                        {product.name}
                      </Link>
                    </TableCell>
                    <TableCell className="mono text-xs text-ink-2">{product.sku}</TableCell>
                    <TableCell numeric>{product.quantity}</TableCell>
                    <TableCell numeric>{formatMoney(product.revenue, ADMIN_LOCALE)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
