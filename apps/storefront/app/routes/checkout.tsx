import {
  ApiError,
  ApiUnavailableError,
  isApiError,
  isConflict,
  unwrap,
} from "@multitenant/api-client";
import { Alert, Button, Card, CardTitle, Checkbox, TextField } from "@multitenant/ui";
import {
  data,
  Form,
  Link,
  redirect,
  type ShouldRevalidateFunctionArgs,
  useNavigation,
} from "react-router";

import { LOGIN_PATH, withNext } from "~/account/paths";
import {
  CART_PATH,
  CHECKOUT_PATH,
  canCheckOut,
  isCartId,
  matchesDisplayedCart,
  parseCartVersion,
} from "~/cart/cart";
import { pageMeta } from "~/catalogue/meta";
import { type AddressValues, addressLines } from "~/checkout/address";
import {
  CART_CHANGED_SINCE_OPENED,
  CHECKOUT_UNAVAILABLE,
  type CheckoutFailure,
  checkoutFailure,
  checkoutRequest,
  NEW_ADDRESS,
  parseCheckout,
  readCheckoutValues,
} from "~/checkout/checkout-form";
import { CONFIRMATION_PATH, toConfirmation } from "~/checkout/confirmation";
import { commitConfirmation } from "~/checkout/confirmation.server";
import { AddressFields } from "~/components/address-fields";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import type { StorefrontApi } from "~/lib/api.server";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/checkout";

async function accountOf(api: StorefrontApi, signedIn: boolean, signal: AbortSignal) {
  if (!signedIn) {
    return { customer: null, addresses: [] };
  }

  const [{ data: customer }, { data: addresses }] = await orSignedOut(
    Promise.all([
      unwrap(api.GET("/v1/me", { signal })),
      unwrap(api.GET("/v1/me/addresses", { signal })),
    ]),
  );

  return { customer, addresses };
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, cart, signedIn } = storefrontOf(context);
  const current = await orSignedOut(cart.current());

  if (current === null || !canCheckOut(current)) {
    throw redirect(CART_PATH);
  }

  const { customer, addresses } = await accountOf(api, signedIn, request.signal);

  return {
    cart: current,
    email: customer?.email ?? null,
    addresses,
  };
}

export function shouldRevalidate({
  actionStatus,
  defaultShouldRevalidate,
}: Pick<ShouldRevalidateFunctionArgs, "actionStatus" | "defaultShouldRevalidate">) {
  return actionStatus === 409 || defaultShouldRevalidate;
}

export async function action({ request, context }: Route.ActionArgs) {
  const { api, cart, signedIn, flash } = storefrontOf(context);
  const form = await request.formData();
  const current = await orSignedOut(cart.current());
  const submittedId = form.get("cart_id");
  const cartGone = () => {
    flash({ tone: "danger", message: "Twój koszyk wygasł albo jest pusty." });
    return redirect(CART_PATH);
  };

  const cartId = current?.id ?? (isCartId(submittedId) ? submittedId : null);

  if (cartId === null || current?.items.length === 0) {
    throw cartGone();
  }

  if (!matchesDisplayedCart(current, form)) {
    return data(cartChangedFailure(form), { status: 409 });
  }

  const { customer, addresses } = await accountOf(api, signedIn, request.signal);
  const parsed = parseCheckout(form, {
    accountEmail: customer?.email ?? null,
    savedAddressIds: addresses.map((address) => address.id),
  });

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  let order: Awaited<ReturnType<typeof placeOrder>>;

  try {
    order = await placeOrder(
      api,
      checkoutRequest(
        { id: cartId, version: parseCartVersion(form.get("cart_version")) },
        parsed.checkout,
      ),
      request.signal,
    );
  } catch (error) {
    if (isApiError(error, 401)) {
      throw data(null, { status: 401, statusText: "Unauthorized" });
    }

    if (isApiError(error, 404) || isConflict(error, "cart_checked_out")) {
      cart.forget();
      throw cartGone();
    }

    if (isConflict(error, "cart_changed")) {
      cart.refresh();
    }

    const failure = checkoutFailure(error, readCheckoutValues(form));

    if (failure !== null) {
      return data(failure, { status: failureStatus(error) });
    }

    if (error instanceof ApiError || error instanceof ApiUnavailableError) {
      return data(unavailable(form), { status: 503 });
    }

    throw error;
  }

  const { choice } = parsed.checkout;

  if (choice.kind === "address" && choice.save) {
    const saved = await saveAddress(api, choice.address, addresses.length === 0, request.signal);

    if (!saved) {
      flash({
        tone: "danger",
        message: "Zamówienie zostało złożone, ale nie udało się zapisać adresu na koncie.",
      });
    }
  }

  cart.forget();

  return redirect(CONFIRMATION_PATH, {
    headers: { "Set-Cookie": await commitConfirmation(toConfirmation(order)) },
  });
}

async function placeOrder(
  api: StorefrontApi,
  body: ReturnType<typeof checkoutRequest>,
  signal: AbortSignal,
) {
  const { data: order } = await unwrap(api.POST("/v1/checkout", { body, signal }));

  return order;
}

async function saveAddress(
  api: StorefrontApi,
  address: AddressValues,
  isFirst: boolean,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    await unwrap(
      api.POST("/v1/me/addresses", {
        body: {
          full_name: address.full_name,
          street: address.street,
          city: address.city,
          postal_code: address.postal_code,
          country_code: address.country_code,
          is_default: isFirst,
        },
        signal,
      }),
    );

    return true;
  } catch (error) {
    if (error instanceof ApiError || error instanceof ApiUnavailableError) {
      return false;
    }

    throw error;
  }
}

function failureStatus(error: unknown): 409 | 422 | 429 {
  if (isApiError(error, 429)) {
    return 429;
  }

  return isConflict(error) ? 409 : 422;
}

function cartChangedFailure(form: FormData): CheckoutFailure {
  return {
    message: CART_CHANGED_SINCE_OPENED,
    errors: {},
    values: readCheckoutValues(form),
    cartChanged: true,
  };
}

function unavailable(form: FormData): CheckoutFailure {
  return {
    message: CHECKOUT_UNAVAILABLE,
    errors: {},
    values: readCheckoutValues(form),
    cartChanged: false,
  };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Zamówienie", noindex: true });
}

function AddressChoice({
  addresses,
  failure,
}: {
  addresses: Route.ComponentProps["loaderData"]["addresses"];
  failure: CheckoutFailure | undefined;
}) {
  const defaultId = (addresses.find((address) => address.is_default) ?? addresses[0])?.id;
  const selected = failure?.values.address_id ?? String(defaultId ?? NEW_ADDRESS);

  return (
    <fieldset className="group flex flex-col gap-4">
      <legend className="mb-4 text-heading-sm">Adres dostawy</legend>
      {failure?.errors.address_id !== undefined && (
        <p role="alert" className="text-body-sm text-danger">
          {failure.errors.address_id}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {addresses.map((address) => (
          <label
            key={address.id}
            className="flex cursor-pointer gap-3 rounded-lg border border-hairline p-4 has-checked:border-accent has-checked:bg-accent-soft"
          >
            <input
              type="radio"
              name="address_id"
              value={address.id}
              defaultChecked={selected === String(address.id)}
              className="mt-1 size-4 shrink-0 accent-accent"
            />
            <span className="flex flex-col text-body-sm text-ink-secondary">
              {addressLines(address).map((line, index) => (
                <span key={line} className={index === 0 ? "font-medium text-ink" : undefined}>
                  {line}
                </span>
              ))}
            </span>
          </label>
        ))}
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-hairline-strong p-4 has-checked:border-accent has-checked:bg-accent-soft">
          <input
            id="address-new"
            type="radio"
            name="address_id"
            value={NEW_ADDRESS}
            defaultChecked={selected === NEW_ADDRESS}
            className="size-4 shrink-0 accent-accent"
          />
          <span className="text-body-sm font-medium text-ink">Nowy adres</span>
        </label>
      </div>
      <div className="hidden flex-col gap-5 pt-2 group-has-[#address-new:checked]:flex">
        <AddressFields values={failure?.values} errors={failure?.errors} required={false} />
        <PhoneField failure={failure} />
        <Checkbox
          name="save_address"
          label="Zapisz ten adres na koncie"
          defaultChecked={failure?.values.save_address ?? true}
        />
      </div>
    </fieldset>
  );
}

function PhoneField({ failure }: { failure: CheckoutFailure | undefined }) {
  return (
    <TextField
      label="Telefon (opcjonalnie)"
      name="phone"
      type="tel"
      autoComplete="shipping tel"
      maxLength={32}
      hint="Kurier może zadzwonić przed doręczeniem."
      defaultValue={failure?.values.phone}
      error={failure?.errors.phone}
    />
  );
}

export default function CheckoutPage({ loaderData, actionData }: Route.ComponentProps) {
  const { cart, email, addresses } = loaderData;
  const navigation = useNavigation();
  const submitting = navigation.state !== "idle" && navigation.formAction === CHECKOUT_PATH;
  const signedIn = email !== null;

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-display-lg">Zamówienie</h1>
        <Link
          to={CART_PATH}
          className="text-body-sm text-accent-text underline-offset-4 hover:underline"
        >
          ← Wróć do koszyka
        </Link>
      </div>
      {actionData !== undefined && (
        <Alert tone="danger">
          {actionData.message}
          {actionData.cartChanged && (
            <>
              {" "}
              <Link to={CART_PATH} className="font-medium underline underline-offset-4">
                Przejdź do koszyka
              </Link>
            </>
          )}
        </Alert>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12">
        <Form
          method="post"
          action={CHECKOUT_PATH}
          noValidate
          aria-busy={submitting}
          className="flex flex-col gap-10"
          onSubmit={(event) => {
            if (submitting) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="cart_id" value={cart.id} />
          <input type="hidden" name="cart_version" value={cart.version} />
          <input type="hidden" name="cart_total" value={cart.total.amount} />
          <section className="flex flex-col gap-4">
            <h2 className="text-heading-sm">Kontakt</h2>
            {signedIn ? (
              <p className="text-body text-ink-secondary">
                Potwierdzenie wyślemy na <span className="font-medium text-ink">{email}</span>.
              </p>
            ) : (
              <>
                <TextField
                  label="E-mail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  hint="Wyślemy na niego potwierdzenie zamówienia."
                  defaultValue={actionData?.values.email}
                  error={actionData?.errors.email}
                />
                <p className="text-body-sm text-ink-mute">
                  Masz konto?{" "}
                  <Link
                    to={withNext(LOGIN_PATH, CHECKOUT_PATH)}
                    className="text-accent-text underline-offset-4 hover:underline"
                  >
                    Zaloguj się
                  </Link>
                  , a koszyk przejdzie razem z Tobą.
                </p>
              </>
            )}
          </section>
          {signedIn && addresses.length > 0 ? (
            <AddressChoice addresses={addresses} failure={actionData} />
          ) : (
            <section className="flex flex-col gap-5">
              <h2 className="text-heading-sm">Adres dostawy</h2>
              <AddressFields values={actionData?.values} errors={actionData?.errors} />
              <PhoneField failure={actionData} />
              {signedIn && (
                <Checkbox
                  name="save_address"
                  label="Zapisz ten adres na koncie"
                  defaultChecked={actionData?.values.save_address ?? true}
                />
              )}
            </section>
          )}
          <div className="flex flex-col gap-3 border-t border-hairline pt-6">
            <Button type="submit" disabled={submitting} className="sm:self-start">
              {submitting ? "Składanie zamówienia…" : "Zamawiam z obowiązkiem zapłaty"}
            </Button>
            <p className="text-caption text-ink-mute">
              Płatność online uruchomimy wkrótce. Zamówienie zostanie przyjęte ze statusem „Oczekuje
              na płatność”.
            </p>
          </div>
        </Form>
        <Card padding="lg" className="flex flex-col gap-6 lg:sticky lg:top-6">
          <CardTitle>Twoje zamówienie</CardTitle>
          <ul className="flex flex-col gap-3">
            {cart.items.map((line) => (
              <li key={line.product_id} className="flex justify-between gap-4 text-body-sm">
                <span className="min-w-0 text-ink-secondary">
                  <span className="text-ink">{line.name}</span> × {line.quantity}
                </span>
                <Price money={line.total} className="shrink-0" />
              </li>
            ))}
          </ul>
          <OrderTotals
            subtotal={cart.subtotal}
            shipping={cart.shipping}
            total={cart.total}
            className="border-t border-hairline pt-4"
          />
        </Card>
      </div>
    </main>
  );
}
