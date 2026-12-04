import { buttonClassName, CheckIcon, cx } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Link, redirect } from "react-router";

import { REGISTER_PATH } from "~/account/paths";
import { pageMeta } from "~/catalogue/meta";
import { addressLines } from "~/checkout/address";
import { readConfirmation } from "~/checkout/confirmation.server";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import { accountOrderHref, formatDateTime } from "~/orders/orders";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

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

type StepTone = "done" | "current" | "todo";

const stepMarks: Record<StepTone, string> = {
  done: "bg-ok",
  current: "bg-accent",
  todo: "bg-bg shadow-[inset_0_0_0_2px_var(--line-strong)]",
};

function Step({ tone, title, children }: { tone: StepTone; title: string; children: ReactNode }) {
  return (
    <li className="relative pl-4">
      <span
        aria-hidden="true"
        className={cx("absolute top-1.5 -left-1.5 size-2.5", stepMarks[tone])}
      />
      <strong className="text-sm font-semibold">{title}</strong>
      <span className="block text-sm text-ink-2">{children}</span>
    </li>
  );
}

export default function OrderConfirmation({ loaderData }: Route.ComponentProps) {
  const { confirmation, signedIn } = loaderData;
  const store = useStorefront();
  const placed = formatDateTime(confirmation.placedAt, store.locale);
  const { address } = confirmation;

  return (
    <main className="shell flex max-w-3xl! flex-col gap-10 pt-8 md:pt-14">
      <header className="flex flex-col gap-5">
        <span className="flex size-12 items-center justify-center bg-ok text-bg">
          <CheckIcon size={24} />
        </span>
        <h1 className="heading text-h1">Dziękujemy za zamówienie!</h1>
        <p className="text-[0.9375rem]">
          Numer zamówienia: <span className="mono font-semibold">{confirmation.number}</span>.
        </p>
        <p className="text-sm text-ink-2">
          Potwierdzenie wysłaliśmy na <span className="text-ink">{confirmation.email}</span>.
          {signedIn && " Status sprawdzisz w koncie."}
        </p>
      </header>
      <ol
        aria-label="Co dalej"
        className="m-0 flex list-none flex-col gap-4 border-l-2 border-line p-0"
      >
        <Step tone="done" title="Zamówienie przyjęte">
          {placed ?? "Przed chwilą"} · <Price money={confirmation.total} />
        </Step>
        <Step tone="current" title="Teraz: czekamy na płatność">
          Gdy ją zaksięgujemy, zaczniemy realizację i damy znać e-mailem.
        </Step>
        <Step tone="todo" title="Wysyłka">
          {address.street}, {address.postal_code} {address.city}
        </Step>
      </ol>
      <section
        aria-labelledby="summary-heading"
        className="flex flex-col gap-5 border border-line bg-surface p-5 md:p-6"
      >
        <h2 id="summary-heading" className="heading text-h4">
          Podsumowanie
        </h2>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
          {confirmation.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span className="text-ink-2">
                <span className="text-ink">{item.name}</span> × {item.quantity}
              </span>
              <Price money={item.total} className="shrink-0" />
            </li>
          ))}
          {confirmation.moreItems > 0 && (
            <li className="text-ink-2">…i {confirmation.moreItems} kolejnych pozycji</li>
          )}
        </ul>
        <OrderTotals
          subtotal={confirmation.subtotal}
          shipping={confirmation.shipping}
          total={confirmation.total}
          className="border-t border-line pt-4"
        />
        <div className="flex flex-col gap-1 border-t border-line pt-4 text-sm">
          <h3 className="eyebrow text-ink-2">Adres dostawy</h3>
          <address className="flex flex-col not-italic">
            {addressLines(address).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>
      </section>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {signedIn ? (
          <Link
            to={accountOrderHref(confirmation.number)}
            className={buttonClassName({ variant: "ink" })}
          >
            Zobacz zamówienie
          </Link>
        ) : (
          <Link to={REGISTER_PATH} className={buttonClassName({ variant: "secondary" })}>
            Załóż konto
          </Link>
        )}
        <Link to="/" className={buttonClassName({ variant: "ghost" })}>
          Wróć do sklepu
        </Link>
      </div>
    </main>
  );
}
