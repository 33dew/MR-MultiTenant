import { Alert, buttonClassName, Card, CardTitle } from "@multitenant/ui";
import { data, Link } from "react-router";

import { CHECKOUT_PATH, canCheckOut, problemLines } from "~/cart/cart";
import { changeCart } from "~/cart/cart-actions.server";
import { pageMeta } from "~/catalogue/meta";
import { CartLineItem } from "~/components/cart/cart-line";
import { OrderTotals } from "~/components/cart/order-totals";
import { EmptyState } from "~/components/empty-state";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/cart";

export async function loader({ context }: Route.LoaderArgs) {
  return { cart: await orSignedOut(storefrontOf(context).cart.current()) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const result = await changeCart(storefrontOf(context).cart, await request.formData());

  return data(result, { status: result.ok ? 200 : 422 });
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Koszyk", noindex: true });
}

export default function CartPage({ loaderData }: Route.ComponentProps) {
  const { cart } = loaderData;

  if (cart === null || cart.items.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-display-lg">Koszyk</h1>
        <EmptyState
          title="Twój koszyk jest pusty"
          action={
            <Link to="/" className={buttonClassName()}>
              Przejdź do sklepu
            </Link>
          }
        >
          Dodaj produkty, które Ci się spodobały, a pojawią się tutaj.
        </EmptyState>
      </main>
    );
  }

  const problems = problemLines(cart);
  const ready = canCheckOut(cart);

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-display-lg">Koszyk</h1>
        <p className="text-body text-ink-mute">
          {cart.items_count} {cart.items_count === 1 ? "sztuka" : "szt."}
        </p>
      </div>
      {problems.length > 0 && (
        <Alert tone="warning">
          {problems.length === 1
            ? "Jedna pozycja wymaga uwagi."
            : `${problems.length} pozycje wymagają uwagi.`}{" "}
          Oznaczone produkty nie są wliczone do sumy. Popraw je, aby złożyć zamówienie.
        </Alert>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12">
        <ul
          aria-label="Produkty w koszyku"
          className="divide-y divide-hairline border-y border-hairline"
        >
          {cart.items.map((line) => (
            <CartLineItem key={line.product_id} line={line} />
          ))}
        </ul>
        <Card padding="lg" className="flex flex-col gap-6 lg:sticky lg:top-6">
          <CardTitle>Podsumowanie</CardTitle>
          <OrderTotals subtotal={cart.subtotal} shipping={cart.shipping} total={cart.total} />
          {ready ? (
            <Link to={CHECKOUT_PATH} className={buttonClassName()}>
              Przejdź do zamówienia
            </Link>
          ) : (
            <span aria-disabled="true" className={`${buttonClassName()} opacity-50`}>
              Przejdź do zamówienia
            </span>
          )}
          <Link
            to="/"
            className="self-center text-body-sm text-accent-text underline-offset-4 hover:underline"
          >
            Kontynuuj zakupy
          </Link>
        </Card>
      </div>
    </main>
  );
}
