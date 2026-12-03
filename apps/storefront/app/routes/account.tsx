import { Card, CardDescription, CardTitle } from "@multitenant/ui";
import { Link, useRouteLoaderData } from "react-router";

import { fullName, memberSince } from "~/account/profile";
import { pageMeta } from "~/catalogue/meta";
import { ACCOUNT_ADDRESSES_PATH, ACCOUNT_ORDERS_PATH } from "~/orders/orders";
import { useStorefront } from "~/store/use-storefront";
import type { Route } from "./+types/account";
import type { loader as accountLoader } from "./account-layout";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Moje konto", noindex: true });
}

function AccountShortcut({
  to,
  title,
  children,
}: {
  to: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className="group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <Card
        tone="soft"
        padding="lg"
        className="flex h-full flex-col gap-2 group-hover:shadow-raised"
      >
        <CardTitle className="group-hover:text-accent-text">{title}</CardTitle>
        <CardDescription>{children}</CardDescription>
      </Card>
    </Link>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-ink-mute">{label}</dt>
      <dd className="text-body text-ink">{children}</dd>
    </div>
  );
}

export default function Account() {
  const store = useStorefront();
  const data = useRouteLoaderData<typeof accountLoader>("routes/account-layout");

  if (data === undefined) {
    return null;
  }

  const { customer } = data;
  const since = memberSince(customer.created_at, store.locale);

  return (
    <div className="flex flex-col gap-6">
      <Card padding="lg" className="flex flex-col gap-6">
        <div>
          <CardTitle>Dane konta</CardTitle>
          <CardDescription className="mt-1">
            Konto działa we wszystkich naszych sklepach.
          </CardDescription>
        </div>
        <dl className="grid gap-5 sm:grid-cols-2">
          <Detail label="Imię i nazwisko">{fullName(customer)}</Detail>
          <Detail label="E-mail">{customer.email}</Detail>
          {customer.phone !== null && <Detail label="Telefon">{customer.phone}</Detail>}
          {since !== null && <Detail label="Klient od">{since}</Detail>}
        </dl>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <AccountShortcut to={ACCOUNT_ORDERS_PATH} title="Zamówienia">
          Historia zamówień w tym sklepie i ich statusy.
        </AccountShortcut>
        <AccountShortcut to={ACCOUNT_ADDRESSES_PATH} title="Adresy">
          Zapisane adresy dostawy, które wybierzesz przy zamówieniu.
        </AccountShortcut>
      </div>
    </div>
  );
}
