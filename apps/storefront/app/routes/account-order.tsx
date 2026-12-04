import { isApiError, unwrap } from "@multitenant/api-client";
import {
  Alert,
  Badge,
  cx,
  OrderStatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import { data, Link } from "react-router";

import { pageMeta } from "~/catalogue/meta";
import { addressLines } from "~/checkout/address";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import {
  ACCOUNT_ORDERS_PATH,
  formatDateTime,
  orderProgress,
  type ProgressStep,
} from "~/orders/orders";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/account-order";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api } = storefrontOf(context);

  try {
    const { data: order } = await orSignedOut(
      unwrap(
        api.GET("/v1/me/orders/{number}", {
          params: { path: { number: params.number } },
          signal: request.signal,
        }),
      ),
    );

    return { order };
  } catch (error) {
    if (isApiError(error, 404)) {
      throw data(null, { status: 404, statusText: "Not Found" });
    }

    throw error;
  }
}

export function meta({ matches, loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, {
    title: loaderData === undefined ? "Zamówienie" : `Zamówienie ${loaderData.order.number}`,
    noindex: true,
  });
}

function OrderProgress({ steps, locale }: { steps: readonly ProgressStep[]; locale: string }) {
  return (
    <ol
      aria-label="Postęp zamówienia"
      className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-4 p-0 sm:grid-cols-5"
    >
      {steps.map((step) => (
        <li
          key={step.label}
          aria-current={step.state === "current" ? "step" : undefined}
          className={cx(
            "flex flex-col gap-0.5 border-t-3 pt-2.5",
            step.state === "done" && "border-ink",
            step.state === "current" && "border-accent",
            step.state === "todo" && "border-line",
          )}
        >
          <span
            className={cx(
              "text-sm",
              step.state === "done" && "font-semibold",
              step.state === "current" && "font-bold text-accent-text",
              step.state === "todo" && "text-ink-2",
            )}
          >
            {step.label}
          </span>
          <span className="mono text-xs text-ink-3">
            {(step.at !== null && formatDateTime(step.at, locale)) || "—"}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function AccountOrder({ loaderData }: Route.ComponentProps) {
  const { order } = loaderData;
  const store = useStorefront();
  const placed = formatDateTime(order.placed_at, store.locale);
  const steps = orderProgress(order);

  return (
    <section aria-labelledby="order-heading" className="flex flex-col gap-6">
      <Link to={ACCOUNT_ORDERS_PATH} className="link self-start text-sm">
        ‹ Wszystkie zamówienia
      </Link>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="order-heading" className="heading text-h2">
          Zamówienie <span className="mono text-[0.8em] font-medium">{order.number}</span>
        </h2>
        <span className="flex flex-wrap items-center gap-3 text-sm text-ink-2 tabular-nums">
          {placed !== null && <>złożone {placed}</>}
          <OrderStatusBadge status={order.status} />
        </span>
      </div>
      {steps === null ? (
        <Alert tone="danger" title="Zamówienie anulowane">
          Nie realizujemy go. Jeśli coś było opłacone, zwrot trafi na konto, z którego przyszła
          płatność.
        </Alert>
      ) : (
        <OrderProgress steps={steps} locale={store.locale} />
      )}
      <div className="flex flex-wrap gap-x-12 gap-y-8">
        <div className="min-w-0 flex-[2_1_420px]">
          <Table className="text-sm">
            <caption className="sr-only">Pozycje zamówienia</caption>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Produkt</TableHeaderCell>
                <TableHeaderCell numeric>Ilość</TableHeaderCell>
                <TableHeaderCell numeric className="max-sm:hidden">
                  Cena
                </TableHeaderCell>
                <TableHeaderCell numeric>Razem</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(order.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="h-13 py-2">
                    <span className="flex flex-col gap-0.5">
                      {item.name}
                      <span className="mono text-xs text-ink-3">{item.sku}</span>
                    </span>
                  </TableCell>
                  <TableCell numeric>{item.quantity}</TableCell>
                  <TableCell numeric className="max-sm:hidden">
                    <Price money={item.unit_price} />
                  </TableCell>
                  <TableCell numeric>
                    <Price money={item.total} className="font-semibold" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <OrderTotals
            subtotal={order.subtotal}
            shipping={order.shipping}
            total={order.total}
            className="mt-4 sm:ml-auto sm:max-w-80"
          />
        </div>
        <dl className="m-0 flex flex-[1_1_220px] flex-col gap-1.5 text-sm">
          <dt className="eyebrow text-ink-2">Dostawa</dt>
          <dd className="m-0 mb-3.5">
            <address className="flex flex-col not-italic">
              {addressLines(order.shipping_address).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </dd>
          <dt className="eyebrow text-ink-2">Płatność</dt>
          <dd className="m-0 mb-3.5 flex flex-wrap items-center gap-2">
            {order.paid_at !== null ? (
              <>
                <Badge tone="info">Opłacone</Badge>
                {formatDateTime(order.paid_at, store.locale)}
              </>
            ) : order.status === "cancelled" ? (
              <Badge tone="neutral" mark="none">
                Bez płatności
              </Badge>
            ) : (
              <Badge tone="warning" mark="hollow">
                Czekamy na płatność
              </Badge>
            )}
          </dd>
          <dt className="eyebrow text-ink-2">Powiadomienia</dt>
          <dd className="m-0 break-words">{order.email}</dd>
        </dl>
      </div>
    </section>
  );
}
