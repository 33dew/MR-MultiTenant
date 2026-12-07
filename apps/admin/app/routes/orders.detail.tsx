import {
  Button,
  cx,
  formatMoney,
  OrderStatusBadge,
  orderStatusLabel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@multitenant/ui";
import type { ReactNode } from "react";
import { data, Form, Link, useNavigation } from "react-router";

import { ConfirmForm, FailureAlert } from "~/components/form-parts";
import { pageTitleClassName } from "~/components/page-header";
import { Panel } from "~/components/panel";
import { StoreDot } from "~/components/store-dot";
import { legalEditorHref } from "~/legal/legal-data";
import {
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { crumbs } from "~/lib/crumbs";
import { conflict } from "~/lib/form-errors";
import { addressLines, formatDate, formatDateTime, formatNumericDateTime } from "~/lib/format";
import { deleteConfirmed } from "~/lib/forms";
import { pageTitle } from "~/navigation";
import { needsConfirmation, parseTransition, transitionLabel } from "~/orders/order-status";
import { orderTimeline } from "~/orders/order-timeline";
import { changeOrderStatus, getOrder } from "~/orders/orders.server";

import type { Route } from "./+types/orders.detail";

function orderId(value: string): number {
  return /^[1-9]\d{0,9}$/.test(value) ? Number(value) : notFound();
}

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, stores } = adminOf(context);
  const order = await orRouteError(getOrder(api, orderId(params.id), request.signal));
  const store = stores.find(({ id }) => id === order.store?.id) ?? null;

  return { order, storeTheme: store?.theme ?? null };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ order }) => [
  { label: "Zamówienia", href: "/orders" },
  { label: order.number },
]);

export async function action({ context, request, params }: Route.ActionArgs) {
  const { api, session } = adminOf(context);
  const id = orderId(params.id);
  const form = await request.formData();

  if (form.get("intent") !== "status") {
    throw data(null, { status: 400, statusText: "Bad Request" });
  }

  try {
    const order = await getOrder(api, id, request.signal);
    const status = parseTransition(form.get("status"), order.allowed_transitions);

    if (status === null) {
      return data(
        conflict(
          `Zamówienia w statusie „${orderStatusLabel(order.status)}” nie można przenieść do tego statusu. Odśwież stronę.`,
        ),
        { status: 409 },
      );
    }

    if (needsConfirmation(status) && !deleteConfirmed(form)) {
      return data(conflict("Potwierdź anulowanie zamówienia.", form), { status: 409 });
    }

    const updated = await changeOrderStatus(api, id, status, request.signal);

    return redirectWithFlash(session, `/orders/${id}`, {
      tone: "success",
      message: `Zamówienie ${updated.number}: ${orderStatusLabel(updated.status).toLowerCase()}.`,
    });
  } catch (error) {
    return formFailure(error);
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: pageTitle(
        loaderData === undefined ? "Zamówienie" : `Zamówienie ${loaderData.order.number}`,
      ),
    },
  ];
}

function AsideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5 border border-line bg-surface p-3.5">
      <h2 className="eyebrow text-[0.6875rem] text-ink-3">{title}</h2>
      {children}
    </section>
  );
}

export default function OrderDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { order, storeTheme } = loaderData;
  const forward = order.allowed_transitions.filter((status) => !needsConfirmation(status));
  const cancellable = order.allowed_transitions.some(needsConfirmation);
  const navigation = useNavigation();
  const changing =
    navigation.state === "submitting" && navigation.formData?.get("intent") === "status";
  const pendingStatus = navigation.formData?.get("status");
  const items = order.items ?? [];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={cx(pageTitleClassName, "mono font-semibold")}>
            <span className="sr-only">Zamówienie </span>
            {order.number}
          </h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
          <span className="tabular-nums">{formatNumericDateTime(order.placed_at)}</span>
          <span aria-hidden="true">·</span>
          {storeTheme !== null && <StoreDot theme={storeTheme} />}
          {order.store?.name ?? "—"}
        </p>
      </header>
      <FailureAlert failure={actionData} />

      <ol
        aria-label="Przebieg statusów"
        className="grid border border-line bg-surface sm:auto-cols-fr sm:grid-flow-col"
      >
        {orderTimeline(order).map((step) => (
          <li
            key={step.status}
            aria-current={step.state === "current" ? "step" : undefined}
            className={cx(
              "flex flex-col gap-0.5 border-t-3 px-3.5 py-2.5 sm:not-first:border-l sm:not-first:border-l-line",
              step.state === "done" && "border-t-ok",
              step.state === "current" &&
                (step.status === "cancelled" ? "border-t-err bg-sunk" : "border-t-ink bg-sunk"),
              step.state === "upcoming" && "border-t-line",
            )}
          >
            <span
              className={cx(
                step.state === "upcoming" ? "text-ink-2" : "font-semibold",
                step.state === "current" && "font-bold",
              )}
            >
              {orderStatusLabel(step.status)}
            </span>
            <span className="mono text-[0.6875rem] text-ink-3">
              {step.date === null ? "—" : formatNumericDateTime(step.date)}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-start gap-4.5">
        <div className="flex min-w-0 flex-[2_1_35rem] flex-col gap-4.5">
          <Panel flush title={`Pozycje · ${items.length}`} titleId="items-title">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Produkt</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell numeric>Ilość</TableHeaderCell>
                  <TableHeaderCell numeric>Cena</TableHeaderCell>
                  <TableHeaderCell numeric>Razem</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      {item.product_id === null ? (
                        item.name
                      ) : (
                        <Link to={`/products/${item.product_id}`} className="link">
                          {item.name}
                        </Link>
                      )}
                    </TableCell>
                    <TableCell className="mono text-xs text-ink-3">{item.sku}</TableCell>
                    <TableCell numeric>{item.quantity}</TableCell>
                    <TableCell numeric>{formatMoney(item.unit_price, ADMIN_LOCALE)}</TableCell>
                    <TableCell numeric>{formatMoney(item.total, ADMIN_LOCALE)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <dl className="grid grid-cols-[1fr_8rem] justify-items-end gap-1 px-3.5 py-3">
              <dt className="text-ink-2">Produkty</dt>
              <dd className="tabular-nums">{formatMoney(order.subtotal, ADMIN_LOCALE)}</dd>
              <dt className="text-ink-2">Dostawa</dt>
              <dd className="tabular-nums">{formatMoney(order.shipping, ADMIN_LOCALE)}</dd>
              <dt className="font-[650]">Razem</dt>
              <dd className="text-[0.9375rem] font-bold tabular-nums">
                {formatMoney(order.total, ADMIN_LOCALE)}
              </dd>
            </dl>
          </Panel>

          <Panel
            title="Następny krok"
            titleId="next-step-title"
            strong={order.allowed_transitions.length > 0}
          >
            {order.allowed_transitions.length === 0 ? (
              <p className="text-ink-2">
                To zamówienie jest w statusie końcowym, nie można go już zmienić.
              </p>
            ) : (
              <>
                {forward.length > 0 && (
                  <Form method="post" className="flex flex-wrap gap-2">
                    <input type="hidden" name="intent" value="status" />
                    {forward.map((status, index) => (
                      <Button
                        key={status}
                        type="submit"
                        name="status"
                        value={status}
                        size="sm"
                        variant={index === 0 ? "primary" : "secondary"}
                        disabled={changing}
                      >
                        {changing && pendingStatus === status
                          ? "Zapisywanie…"
                          : transitionLabel(status)}
                      </Button>
                    ))}
                  </Form>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-2.5">
                  <span className="text-xs text-ink-2">
                    Dozwolone przejścia z „{orderStatusLabel(order.status)}”:{" "}
                    {order.allowed_transitions.map(orderStatusLabel).join(", ")}.
                  </span>
                  {cancellable && (
                    <ConfirmForm
                      label="Anuluj zamówienie"
                      confirmation={`Anulować zamówienie ${order.number}? Zarezerwowane sztuki wrócą do magazynu. Tej operacji nie można cofnąć.`}
                      confirmLabel="Tak, anuluj"
                      pendingLabel="Anulowanie…"
                      hiddenFields={{ status: "cancelled" }}
                      intent="status"
                      quiet
                    />
                  )}
                </div>
              </>
            )}
          </Panel>
        </div>

        <aside aria-label="Klient i dostawa" className="flex flex-[1_1_18rem] flex-col gap-4.5">
          <AsideCard title="Klient">
            {order.customer == null ? (
              <span className="font-semibold">Gość</span>
            ) : (
              <Link to={`/customers/${order.customer.id}`} className="link font-semibold">
                {order.customer.name}
              </Link>
            )}
            <span className="text-ink-2">{order.email}</span>
            {order.customer != null && (
              <Link
                to={`/orders?klient=${order.customer.id}`}
                className="link text-xs text-accent-text"
              >
                Wszystkie zamówienia klienta
              </Link>
            )}
          </AsideCard>
          <AsideCard title="Adres dostawy">
            <address className="flex flex-col not-italic">
              {addressLines(order.shipping_address).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </AsideCard>
          <AsideCard title="Płatność">
            <span>
              {order.paid_at === null ? "Nieopłacone" : `Opłacone ${formatDateTime(order.paid_at)}`}
            </span>
            <span className="text-xs text-ink-3">Waluta: {order.currency}</span>
          </AsideCard>
          <AsideCard title="Zaakceptowane dokumenty">
            {(order.accepted_documents ?? []).length === 0 ? (
              <span className="text-ink-2">Brak zapisanej akceptacji.</span>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {(order.accepted_documents ?? []).map((document) => (
                  <li key={document.id}>
                    {order.store == null ? (
                      document.title
                    ) : (
                      <Link
                        to={legalEditorHref(order.store.id, document.type, document.version)}
                        className="link"
                      >
                        {document.title}
                      </Link>
                    )}{" "}
                    <span className="mono text-xs text-ink-3">
                      v{document.version} · od {formatDate(document.effective_from)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AsideCard>
        </aside>
      </div>
    </>
  );
}
