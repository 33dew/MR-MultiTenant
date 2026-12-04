import { Alert, buttonClassName, ClockIcon, EmptyState } from "@multitenant/ui";
import { data, Link, useRouteLoaderData } from "react-router";

import { loginLinkFor } from "~/account/paths";
import { CART_PATH, CHECKOUT_PATH, canCheckOut, problemLines } from "~/cart/cart";
import { changeCart } from "~/cart/cart-actions.server";
import { CATALOGUE_PATH } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { CartLineItem } from "~/components/cart/cart-line";
import { OrderTotals } from "~/components/cart/order-totals";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/cart";
import type { loader as layoutLoader } from "./store-layout";

const lineForms: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "pozycja",
  few: "pozycje",
  many: "pozycji",
};

const polishPlurals = new Intl.PluralRules("pl");

function lineCountLabel(count: number): string {
  return `${count} ${lineForms[polishPlurals.select(count)] ?? "pozycji"}`;
}

function problemTitle(count: number): string {
  if (count === 1) {
    return "Jedna pozycja wymaga uwagi, zanim przejdziesz dalej";
  }

  const verb = polishPlurals.select(count) === "few" ? "wymagają" : "wymaga";

  return `${lineCountLabel(count)} ${verb} uwagi, zanim przejdziesz dalej`;
}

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

function useSignedIn(): boolean {
  return useRouteLoaderData<typeof layoutLoader>("routes/store-layout")?.signedIn ?? false;
}

function CartHeading({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap items-baseline gap-4 border-b border-ink pb-5 md:pb-6">
      <h1 className="heading text-[2.25rem] leading-none md:text-d2">Koszyk</h1>
      <span className="mono text-[0.8125rem] text-ink-3">{lineCountLabel(count)}</span>
    </div>
  );
}

export default function CartPage({ loaderData }: Route.ComponentProps) {
  const { cart } = loaderData;
  const signedIn = useSignedIn();
  const login = (
    <Link to={loginLinkFor(CART_PATH, "")} className={buttonClassName({ variant: "secondary" })}>
      Zaloguj się
    </Link>
  );

  if (cart === null || cart.items.length === 0) {
    return (
      <main className="shell flex flex-col gap-6 pt-6 md:pt-10">
        <CartHeading count={0} />
        <EmptyState
          eyebrow="0 produktów"
          title="Koszyk jest pusty"
          actions={
            <>
              <Link to={CATALOGUE_PATH} className={buttonClassName()}>
                Przeglądaj produkty
              </Link>
              {!signedIn && login}
            </>
          }
        >
          {signedIn
            ? "Dodaj produkty, które Ci się spodobały, a pojawią się tutaj."
            : "Produkty dodane na innym urządzeniu zobaczysz po zalogowaniu — koszyk zalogowanego klienta jest zapisany w koncie."}
        </EmptyState>
      </main>
    );
  }

  const problems = problemLines(cart);
  const ready = canCheckOut(cart);
  const madeToOrder = cart.items.some((line) => line.product?.availability === "made_to_order");

  return (
    <main className="shell flex flex-col pt-6 md:pt-10">
      <CartHeading count={cart.items.length} />
      {problems.length > 0 && (
        <Alert tone="warning" title={problemTitle(problems.length)} className="mt-6">
          Oznaczone produkty nie są wliczone do sumy. Popraw je, aby złożyć zamówienie.
        </Alert>
      )}
      <div className="mt-6 flex flex-wrap items-start gap-x-16 gap-y-10 md:mt-8">
        <div className="min-w-0 flex-[999_1_640px]">
          <div aria-hidden="true" className="eyebrow hidden gap-4 pb-3 text-ink-3 md:flex">
            <span className="flex-1">Produkt</span>
            <span className="w-44">Ilość</span>
            <span className="w-32 text-right">Razem</span>
            <span className="w-11" />
          </div>
          <ul aria-label="Produkty w koszyku" className="m-0 list-none border-b border-line p-0">
            {cart.items.map((line) => (
              <CartLineItem key={line.product_id} line={line} />
            ))}
          </ul>
          <Link to={CATALOGUE_PATH} className={`${buttonClassName({ variant: "ghost" })} mt-5`}>
            ‹ Kontynuuj zakupy
          </Link>
        </div>
        <aside
          aria-labelledby="cart-summary"
          className="flex w-full flex-[1_1_340px] flex-col gap-4.5 rounded-sm border border-line bg-surface p-6 md:max-w-105 md:p-7 lg:sticky lg:top-6"
        >
          <h2 id="cart-summary" className="heading text-h3">
            Podsumowanie
          </h2>
          <OrderTotals
            subtotal={cart.subtotal}
            shipping={cart.shipping}
            total={cart.total}
            count={cart.items_count}
          />
          {madeToOrder && (
            <div className="flex gap-2.5 rounded-sm bg-accent-soft p-3 text-sm">
              <ClockIcon className="shrink-0 text-accent-text" />
              <span>
                W koszyku jest produkt na zamówienie. Wyślemy całość razem, gdy ostatni wydruk
                będzie gotowy.
              </span>
            </div>
          )}
          {ready ? (
            <Link to={CHECKOUT_PATH} className={buttonClassName({ size: "lg" })}>
              Przejdź do zamówienia
            </Link>
          ) : (
            <>
              <span
                aria-disabled="true"
                aria-describedby="cart-blocked"
                className={buttonClassName({ size: "lg" })}
              >
                Przejdź do zamówienia
              </span>
              <p id="cart-blocked" className="text-sm font-semibold text-err">
                Najpierw popraw oznaczone pozycje.
              </p>
            </>
          )}
          {!signedIn && (
            <p className="text-sm text-ink-2">
              Masz konto?{" "}
              <Link to={loginLinkFor(CHECKOUT_PATH, "")} className="link text-ink">
                Zaloguj się
              </Link>
              , by użyć zapisanych adresów.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
