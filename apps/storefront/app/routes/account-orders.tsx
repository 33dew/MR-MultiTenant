import { unwrap } from "@multitenant/api-client";
import { buttonClassName, EmptyState, UiLink } from "@multitenant/ui";

import { redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { ListingPagination } from "~/components/listing-controls";
import { OrdersTable } from "~/components/orders-table";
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

  return (
    <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
      <h2 id="orders-heading" className="heading text-h3">
        Zamówienia
      </h2>
      {orders.length === 0 ? (
        <EmptyState
          title="Nie masz jeszcze zamówień"
          titleAs="h3"
          actions={
            <UiLink href="/" className={buttonClassName()}>
              Przejdź do sklepu
            </UiLink>
          }
        >
          Zamówienia złożone w sklepie {store.name} pojawią się tutaj.
        </EmptyState>
      ) : (
        <>
          <OrdersTable orders={orders} />
          <ListingPagination page={page} last={lastPage} />
        </>
      )}
    </section>
  );
}
