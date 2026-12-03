import { unwrap } from "@multitenant/api-client";
import { buttonClassName, OrderStatusBadge } from "@multitenant/ui";
import { Link } from "react-router";

import { redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { EmptyState } from "~/components/empty-state";
import { Pagination } from "~/components/listing-controls";
import { Price } from "~/components/price";
import { accountOrderHref, formatDateTime } from "~/orders/orders";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/account-orders";

const ORDERS_PER_PAGE = 10;

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api } = storefrontOf(context);
  const { page } = parseListParams(url.searchParams);
  const { data: orders, meta } = await orSignedOut(
    unwrap(
      api.GET("/v1/me/orders", {
        params: { query: { page, per_page: ORDERS_PER_PAGE } },
        signal: request.signal,
      }),
    ),
  );

  redirectBeyondLastPage(url, meta);

  return { orders, page: meta.current_page, lastPage: meta.last_page };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Zamówienia", noindex: true });
}

export default function AccountOrders({ loaderData }: Route.ComponentProps) {
  const { orders, page, lastPage } = loaderData;
  const store = useStorefront();

  if (orders.length === 0) {
    return (
      <EmptyState
        title="Nie masz jeszcze zamówień"
        action={
          <Link to="/" className={buttonClassName()}>
            Przejdź do sklepu
          </Link>
        }
      >
        Zamówienia złożone w sklepie {store.name} pojawią się tutaj.
      </EmptyState>
    );
  }

  return (
    <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
      <h2 id="orders-heading" className="text-heading-md">
        Zamówienia
      </h2>
      <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
        {orders.map((order) => (
          <li key={order.number}>
            <Link
              to={accountOrderHref(order.number)}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-4 hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:grid-cols-[1fr_auto_auto] sm:px-2"
            >
              <span className="flex flex-col">
                <span className="text-body font-medium text-ink tabular-nums">{order.number}</span>
                <span className="text-caption text-ink-mute">
                  {formatDateTime(order.placed_at, store.locale)}
                </span>
              </span>
              <OrderStatusBadge status={order.status} className="justify-self-end" />
              <Price
                money={order.total}
                className="col-span-2 text-body text-ink sm:col-span-1 sm:min-w-28 sm:text-right"
              />
            </Link>
          </li>
        ))}
      </ul>
      <Pagination current={page} last={lastPage} />
    </section>
  );
}
