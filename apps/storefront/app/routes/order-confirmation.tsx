import { buttonClassName, Card, CardTitle } from "@multitenant/ui";
import { Link, redirect } from "react-router";

import { REGISTER_PATH } from "~/account/paths";
import { pageMeta } from "~/catalogue/meta";
import { addressLines } from "~/checkout/address";
import { readConfirmation } from "~/checkout/confirmation.server";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import { accountOrderHref } from "~/orders/orders";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/order-confirmation";

export async function loader({ request, context }: Route.LoaderArgs) {
  const confirmation = await readConfirmation(request);

  if (confirmation === null) {
    throw redirect("/");
  }

  return { confirmation, signedIn: storefrontOf(context).signedIn };
}

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, {
    title: "Dziękujemy za zamówienie",
    noindex: true,
  });
}

export default function OrderConfirmation({ loaderData }: Route.ComponentProps) {
  const { confirmation, signedIn } = loaderData;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-3">
        <p className="text-micro font-medium text-accent-text uppercase">Zamówienie przyjęte</p>
        <h1 className="text-display-lg">Dziękujemy za zamówienie!</h1>
        <p className="text-body-lg text-ink-secondary">
          Numer zamówienia:{" "}
          <span className="font-medium text-ink tabular-nums">{confirmation.number}</span>.
          Potwierdzenie wysłaliśmy na adres{" "}
          <span className="font-medium text-ink">{confirmation.email}</span>.
        </p>
      </header>
      <Card padding="lg" className="flex flex-col gap-6">
        <CardTitle>Podsumowanie</CardTitle>
        <ul className="flex flex-col gap-3">
          {confirmation.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 text-body-sm">
              <span className="text-ink-secondary">
                <span className="text-ink">{item.name}</span> × {item.quantity}
              </span>
              <Price money={item.total} className="shrink-0" />
            </li>
          ))}
          {confirmation.moreItems > 0 && (
            <li className="text-body-sm text-ink-mute">
              …i {confirmation.moreItems} kolejnych pozycji
            </li>
          )}
        </ul>
        <OrderTotals
          subtotal={confirmation.subtotal}
          shipping={confirmation.shipping}
          total={confirmation.total}
          className="border-t border-hairline pt-4"
        />
        <div className="flex flex-col gap-1 border-t border-hairline pt-4">
          <h2 className="text-body-sm font-medium text-ink">Adres dostawy</h2>
          <address className="flex flex-col text-body-sm text-ink-secondary not-italic">
            {addressLines(confirmation.address).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>
      </Card>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className={buttonClassName()}>
          Wróć do sklepu
        </Link>
        {signedIn && (
          <Link
            to={accountOrderHref(confirmation.number)}
            className={buttonClassName({ variant: "secondary" })}
          >
            Szczegóły zamówienia
          </Link>
        )}
        {!signedIn && (
          <Link to={REGISTER_PATH} className={buttonClassName({ variant: "secondary" })}>
            Załóż konto
          </Link>
        )}
      </div>
    </main>
  );
}
