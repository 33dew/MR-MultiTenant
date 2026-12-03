import { isApiError, unwrap } from "@multitenant/api-client";
import { Card, CardTitle, OrderStatusBadge } from "@multitenant/ui";
import { data, Link } from "react-router";

import { pageMeta } from "~/catalogue/meta";
import { addressLines } from "~/checkout/address";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import { ACCOUNT_ORDERS_PATH, formatDateTime } from "~/orders/orders";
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

export default function AccountOrder({ loaderData }: Route.ComponentProps) {
  const { order } = loaderData;
  const store = useStorefront();
  const placed = formatDateTime(order.placed_at, store.locale);
  const paid = formatDateTime(order.paid_at, store.locale);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={ACCOUNT_ORDERS_PATH}
        className="self-start text-body-sm text-accent-text underline-offset-4 hover:underline"
      >
        ← Wszystkie zamówienia
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-heading-lg tabular-nums">Zamówienie {order.number}</h2>
          {placed !== null && <p className="text-body-sm text-ink-mute">Złożone {placed}</p>}
        </div>
        <OrderStatusBadge status={order.status} />
      </header>
      <Card padding="lg" className="flex flex-col gap-6">
        <CardTitle>Produkty</CardTitle>
        <ul className="flex flex-col divide-y divide-hairline">
          {(order.items ?? []).map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3 text-body-sm">
              <span className="flex flex-col">
                <span className="text-ink">{item.name}</span>
                <span className="text-caption text-ink-mute">
                  {item.quantity} × <Price money={item.unit_price} /> · SKU {item.sku}
                </span>
              </span>
              <Price money={item.total} className="shrink-0 text-ink" />
            </li>
          ))}
        </ul>
        <OrderTotals
          subtotal={order.subtotal}
          shipping={order.shipping}
          total={order.total}
          className="border-t border-hairline pt-4"
        />
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card tone="soft" padding="lg" className="flex flex-col gap-2">
          <CardTitle>Adres dostawy</CardTitle>
          <address className="flex flex-col text-body-sm text-ink-secondary not-italic">
            {addressLines(order.shipping_address).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </Card>
        <Card tone="soft" padding="lg" className="flex flex-col gap-2">
          <CardTitle>Płatność</CardTitle>
          <p className="text-body-sm text-ink-secondary">
            {paid !== null
              ? `Opłacone ${paid}.`
              : order.status === "cancelled"
                ? "Zamówienie zostało anulowane."
                : "Czekamy na płatność."}
          </p>
          <p className="text-body-sm text-ink-secondary">
            Potwierdzenia wysyłamy na {order.email}.
          </p>
        </Card>
      </div>
    </div>
  );
}
