import { unwrap } from "@multitenant/api-client";
import type { ReactNode } from "react";
import { Link, useRouteLoaderData } from "react-router";

import { fullName, memberSince } from "~/account/profile";
import { pageMeta } from "~/catalogue/meta";
import { OrdersTable } from "~/components/orders-table";
import { ACCOUNT_ORDERS_PATH } from "~/orders/orders";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/account";
import type { loader as accountLoader } from "./account-layout";

const RECENT_ORDERS = 3;

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api } = storefrontOf(context);
  const { data: orders, meta } = await orSignedOut(
    unwrap(
      api.GET("/v1/me/orders", {
        params: { query: { page: 1, per_page: RECENT_ORDERS } },
        signal: request.signal,
      }),
    ),
  );

  return { orders, total: meta.total };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Konto", noindex: true });
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3">
      <dt className="eyebrow text-ink-2">{label}</dt>
      <dd className="m-0 break-words">{children}</dd>
    </div>
  );
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const data = useRouteLoaderData<typeof accountLoader>("routes/account-layout");

  if (data === undefined) {
    return null;
  }

  const { customer } = data;
  const since = memberSince(customer.created_at, store.locale);

  return (
    <>
      <section aria-labelledby="profile-heading" className="flex flex-col gap-4">
        <h2 id="profile-heading" className="heading text-h3">
          Dane konta
        </h2>
        <dl className="m-0 grid gap-x-10 border-t border-line sm:grid-cols-2">
          <Detail label="Imię i nazwisko">{fullName(customer)}</Detail>
          <Detail label="E-mail">{customer.email}</Detail>
          {customer.phone !== null && <Detail label="Telefon">{customer.phone}</Detail>}
          {since !== null && <Detail label="Klient od">{since}</Detail>}
        </dl>
      </section>
      {loaderData.orders.length > 0 && (
        <section aria-labelledby="recent-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="recent-heading" className="heading text-h3">
              Ostatnie zamówienia
            </h2>
            {loaderData.total > loaderData.orders.length && (
              <Link to={ACCOUNT_ORDERS_PATH} className="link text-sm">
                Wszystkie zamówienia ({loaderData.total})
              </Link>
            )}
          </div>
          <OrdersTable orders={loaderData.orders} />
        </section>
      )}
    </>
  );
}
