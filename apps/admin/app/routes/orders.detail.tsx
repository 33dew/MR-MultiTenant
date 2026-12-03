import {
  Button,
  Card,
  CardTitle,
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
import { data, Form, Link, useNavigation } from "react-router";

import { BackLink } from "~/components/back-link";
import { ConfirmForm, FailureAlert } from "~/components/form-parts";
import { PageHeader } from "~/components/page-header";
import {
  adminOf,
  formFailure,
  notFound,
  orRouteError,
  redirectWithFlash,
} from "~/lib/admin.server";
import { ADMIN_LOCALE } from "~/lib/admin-data";
import { conflict } from "~/lib/form-errors";
import { addressLines, formatDateTime } from "~/lib/format";
import { deleteConfirmed } from "~/lib/forms";
import { pageTitle } from "~/navigation";
import { needsConfirmation, parseTransition, transitionLabel } from "~/orders/order-status";
import { changeOrderStatus, getOrder } from "~/orders/orders.server";

import type { Route } from "./+types/orders.detail";

function orderId(value: string): number {
  return /^[1-9]\d{0,9}$/.test(value) ? Number(value) : notFound();
}

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api } = adminOf(context);

  return { order: await orRouteError(getOrder(api, orderId(params.id), request.signal)) };
}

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

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-mute">{label}</dt>
      <dd className="text-body-sm text-ink">{children}</dd>
    </div>
  );
}

export default function OrderDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { order } = loaderData;
  const forward = order.allowed_transitions.filter((status) => !needsConfirmation(status));
  const cancellable = order.allowed_transitions.some(needsConfirmation);
  const navigation = useNavigation();
  const changing =
    navigation.state === "submitting" && navigation.formData?.get("intent") === "status";
  const pendingStatus = navigation.formData?.get("status");

  return (
    <div className="flex flex-col gap-8">
      <BackLink to="/orders">Zamówienia</BackLink>
      <PageHeader
        title={`Zamówienie ${order.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <span>
              {order.store?.name ?? "—"} · złożone {formatDateTime(order.placed_at)}
            </span>
          </span>
        }
      />
      <FailureAlert failure={actionData} />

      <Card padding="lg" className="flex flex-col gap-4">
        <CardTitle>Status</CardTitle>
        {order.allowed_transitions.length === 0 ? (
          <p className="text-body-sm text-ink-mute">
            To zamówienie jest w statusie końcowym, nie można go już zmienić.
          </p>
        ) : (
          <div className="flex flex-wrap items-start gap-3">
            {forward.length > 0 && (
              <Form method="post" className="flex flex-wrap gap-3">
                <input type="hidden" name="intent" value="status" />
                {forward.map((status) => (
                  <Button
                    key={status}
                    type="submit"
                    name="status"
                    value={status}
                    disabled={changing}
                  >
                    {changing && pendingStatus === status
                      ? "Zapisywanie…"
                      : transitionLabel(status)}
                  </Button>
                ))}
              </Form>
            )}
            {cancellable && (
              <ConfirmForm
                label="Anuluj zamówienie"
                confirmation={`Anulować zamówienie ${order.number}? Zarezerwowane sztuki wrócą do magazynu. Tej operacji nie można cofnąć.`}
                confirmLabel="Tak, anuluj"
                pendingLabel="Anulowanie…"
                hiddenFields={{ status: "cancelled" }}
                intent="status"
              />
            )}
          </div>
        )}
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Card padding="lg" className="flex flex-col gap-4">
          <CardTitle>Pozycje</CardTitle>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Produkt</TableHeaderCell>
                <TableHeaderCell numeric>Cena</TableHeaderCell>
                <TableHeaderCell numeric>Ilość</TableHeaderCell>
                <TableHeaderCell numeric>Wartość</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(order.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {item.product_id === null ? (
                      <span className="text-ink">{item.name}</span>
                    ) : (
                      <Link
                        to={`/products/${item.product_id}`}
                        className="text-ink underline-offset-4 hover:text-accent-text hover:underline"
                      >
                        {item.name}
                      </Link>
                    )}
                    <p className="text-caption text-ink-mute">{item.sku}</p>
                  </TableCell>
                  <TableCell numeric>{formatMoney(item.unit_price, ADMIN_LOCALE)}</TableCell>
                  <TableCell numeric>{item.quantity}</TableCell>
                  <TableCell numeric>{formatMoney(item.total, ADMIN_LOCALE)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <dl className="ml-auto grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-body-sm">
            <dt className="text-ink-mute">Produkty</dt>
            <dd className="text-right tabular-nums">{formatMoney(order.subtotal, ADMIN_LOCALE)}</dd>
            <dt className="text-ink-mute">Dostawa</dt>
            <dd className="text-right tabular-nums">{formatMoney(order.shipping, ADMIN_LOCALE)}</dd>
            <dt className="border-t border-hairline pt-2 font-medium text-ink">Razem</dt>
            <dd className="border-t border-hairline pt-2 text-right font-medium tabular-nums">
              {formatMoney(order.total, ADMIN_LOCALE)}
            </dd>
          </dl>
        </Card>
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <CardTitle>Klient</CardTitle>
            <dl className="flex flex-col gap-3">
              <Detail label="Konto">
                {order.customer == null ? (
                  "Zamówienie gościa"
                ) : (
                  <Link
                    to={`/customers/${order.customer.id}`}
                    className="text-accent-text underline-offset-4 hover:underline"
                  >
                    {order.customer.name}
                  </Link>
                )}
              </Detail>
              <Detail label="E-mail">{order.email}</Detail>
              <Detail label="Opłacone">{formatDateTime(order.paid_at)}</Detail>
            </dl>
          </Card>
          <Card padding="lg" className="flex flex-col gap-3">
            <CardTitle>Adres dostawy</CardTitle>
            <address className="flex flex-col text-body-sm text-ink-secondary not-italic">
              {addressLines(order.shipping_address).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </Card>
        </div>
      </div>
    </div>
  );
}
