import {
  ApiError,
  ApiUnavailableError,
  isApiError,
  isConflict,
  unwrap,
} from "@multitenant/api-client";
import {
  Alert,
  Button,
  buttonClassName,
  Checkbox,
  checkControlClassName,
  cx,
  FieldError,
  ProductImage,
  StockAvailability,
  TextField,
} from "@multitenant/ui";
import { type ReactNode, useEffect, useRef } from "react";
import {
  data,
  Form,
  Link,
  redirect,
  type ShouldRevalidateFunctionArgs,
  useNavigation,
  useRouteLoaderData,
} from "react-router";

import { LOGIN_PATH, LOGOUT_PATH, withNext } from "~/account/paths";
import {
  CART_PATH,
  CHECKOUT_PATH,
  canCheckOut,
  isCartId,
  matchesDisplayedCart,
  parseCartVersion,
} from "~/cart/cart";
import { sortedImages } from "~/catalogue/product";
import { type AddressValues, addressLines } from "~/checkout/address";
import {
  CART_CHANGED_SINCE_OPENED,
  CHECKOUT_UNAVAILABLE,
  type CheckoutFailure,
  checkoutFailure,
  checkoutFieldId,
  checkoutRequest,
  errorSummary,
  NEW_ADDRESS,
  parseCheckout,
  readCheckoutValues,
} from "~/checkout/checkout-form";
import { CONFIRMATION_PATH, toConfirmation } from "~/checkout/confirmation";
import { commitConfirmation } from "~/checkout/confirmation.server";
import { AddressFields } from "~/components/address-fields";
import { OrderTotals } from "~/components/cart/order-totals";
import { Price } from "~/components/price";
import { productStock } from "~/components/product-card";
import {
  acceptanceLinks,
  type LegalDocumentLink,
  type LegalLink,
  requiresAcceptance,
} from "~/legal/legal";
import { fetchLegalLinks } from "~/legal/legal.server";
import type { StorefrontApi } from "~/lib/api.server";
import { NEWSLETTER_OPT_IN_FIELD, NEWSLETTER_OPT_IN_LABEL } from "~/newsletter/newsletter";
import { pageMeta } from "~/seo/meta";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/checkout";
import type { loader as layoutLoader } from "./store-layout";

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

  const [{ customer, addresses }, legal] = await Promise.all([
    accountOf(api, signedIn, request.signal),
    fetchLegalLinks(api, request.signal),
  ]);
  const parsed = parseCheckout(form, {
    accountEmail: customer?.email ?? null,
    savedAddressIds: addresses.map((address) => address.id),
    requiresAcceptance: requiresAcceptance(legal),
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

export const handle = { focused: true };

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store, { title: "Zamówienie", noindex: true });
}

function Step({
  number,
  title,
  children,
  className,
  describedBy,
}: {
  number: string;
  title: string;
  children: ReactNode;
  className?: string;
  describedBy?: string;
}) {
  return (
    <fieldset
      aria-describedby={describedBy}
      className={cx("m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0", className)}
    >
      <legend className="mb-3.5 flex items-baseline gap-3.5 p-0">
        <span className="mono text-xs text-ink-3">{number}</span>
        <span className="heading text-h4 md:text-h3">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

const choiceCard =
  "flex cursor-pointer items-start gap-3 rounded-xs border border-line bg-surface p-4 has-checked:border-ink preset-zabawki:rounded-md preset-zabawki:border-2";

function NewAddress({
  failure,
  signedIn,
}: {
  failure: CheckoutFailure | undefined;
  signedIn: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <AddressFields
        values={failure?.values}
        errors={failure?.errors}
        required={!signedIn}
        idPrefix="checkout"
      />
      <PhoneField failure={failure} />
      {signedIn && (
        <Checkbox
          name="save_address"
          label="Zapisz w książce adresowej"
          defaultChecked={failure?.values.save_address ?? true}
        />
      )}
    </div>
  );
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
  const error = failure?.errors.address_id;
  const errorId = `${checkoutFieldId("address_id")}-error`;

  return (
    <Step
      number="02"
      title="Adres dostawy"
      describedBy={error === undefined ? undefined : errorId}
      className="group gap-2.5"
    >
      {error !== undefined && <FieldError id={errorId}>{error}</FieldError>}
      {addresses.map((address, index) => {
        const [name, ...rest] = addressLines(address);

        return (
          <label key={address.id} className={choiceCard}>
            <input
              id={index === 0 ? checkoutFieldId("address_id") : undefined}
              type="radio"
              name="address_id"
              value={address.id}
              aria-invalid={error === undefined ? undefined : true}
              defaultChecked={selected === String(address.id)}
              className={checkControlClassName}
            />
            <span className="flex flex-col gap-0.5">
              <strong>{name}</strong>
              <span className="text-sm text-ink-2">{rest.join(" · ")}</span>
            </span>
          </label>
        );
      })}
      <div className="rounded-xs border border-line bg-surface has-[#address-new:checked]:border-ink preset-zabawki:rounded-md preset-zabawki:border-2">
        <label className="flex cursor-pointer items-center gap-3 p-4">
          <input
            id="address-new"
            type="radio"
            name="address_id"
            value={NEW_ADDRESS}
            aria-invalid={error === undefined ? undefined : true}
            defaultChecked={selected === NEW_ADDRESS}
            className={checkControlClassName}
          />
          <strong>Nowy adres</strong>
        </label>
        <div className="hidden px-4 pb-5 group-has-[#address-new:checked]:block sm:pl-12">
          <NewAddress failure={failure} signedIn />
        </div>
      </div>
    </Step>
  );
}

function PhoneField({ failure }: { failure: CheckoutFailure | undefined }) {
  return (
    <TextField
      label="Telefon"
      optional="(dla kuriera)"
      id={checkoutFieldId("phone")}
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

function LegalLinkText({ link }: { link: LegalLink }) {
  return (
    <a href={link.to} target="_blank" rel="noopener" className="link">
      {link.type === "terms" ? "regulamin" : "politykę prywatności"}
      <span className="sr-only"> (otwiera się w nowej karcie)</span>
    </a>
  );
}

function AcceptTerms({
  links,
  failure,
}: {
  links: readonly LegalDocumentLink[];
  failure: CheckoutFailure | undefined;
}) {
  const { terms, privacy } = acceptanceLinks(links);
  const error = failure?.errors.accept_terms;
  const errorId = `${checkoutFieldId("accept_terms")}-error`;

  if (terms === null && privacy === null) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {terms !== null && <input type="hidden" name="accepted_terms_id" value={terms.id} />}
      {privacy !== null && <input type="hidden" name="accepted_privacy_id" value={privacy.id} />}
      <Checkbox
        key={`${terms?.id ?? 0}-${privacy?.id ?? 0}`}
        id={checkoutFieldId("accept_terms")}
        name="accept_terms"
        required
        defaultChecked={failure?.values.accept_terms ?? false}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : errorId}
        label={
          <>
            Akceptuję {terms !== null && <LegalLinkText link={terms} />}
            {terms !== null && privacy !== null && " i "}
            {privacy !== null && <LegalLinkText link={privacy} />} sklepu.
          </>
        }
      />
      {error !== undefined && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

function FailureSummary({ failure }: { failure: CheckoutFailure }) {
  const summary = errorSummary(failure.errors);
  const alert = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each failed submit moves focus back to the summary
  useEffect(() => {
    alert.current?.focus();
  }, [failure]);

  return (
    <Alert
      ref={alert}
      tabIndex={-1}
      tone="danger"
      title={
        summary.length > 0
          ? `Popraw ${fieldCountLabel(summary.length)}, żeby złożyć zamówienie`
          : failure.message
      }
    >
      {summary.length > 0 ? (
        <span className="flex flex-wrap gap-x-2">
          {summary.map((item, index) => (
            <span key={item.field}>
              {index > 0 && <span aria-hidden="true">· </span>}
              <a href={item.href} className="link text-ink">
                {item.label}
              </a>
            </span>
          ))}
        </span>
      ) : (
        failure.cartChanged && (
          <Link to={CART_PATH} className="link font-semibold text-ink">
            Przejdź do koszyka
          </Link>
        )
      )}
    </Alert>
  );
}

const fieldForms: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "pole",
  few: "pola",
  many: "pól",
};

const polishPlurals = new Intl.PluralRules("pl");

function fieldCountLabel(count: number): string {
  return count === 1
    ? "jedno pole"
    : `${count} ${fieldForms[polishPlurals.select(count)] ?? "pola"}`;
}

export default function CheckoutPage({ loaderData, actionData }: Route.ComponentProps) {
  const { cart, email, addresses } = loaderData;
  const navigation = useNavigation();
  const submitting = navigation.state !== "idle" && navigation.formAction === CHECKOUT_PATH;
  const signedIn = email !== null;
  const legal = useRouteLoaderData<typeof layoutLoader>("routes/store-layout")?.legal ?? [];

  return (
    <main className="shell max-w-310 pt-6 pb-16 md:pt-10 md:pb-24">
      <h1 className="heading border-b border-ink pb-5 text-h2 md:pb-6 md:text-h1">Zamówienie</h1>
      {signedIn && <Form id="checkout-logout" method="post" action={LOGOUT_PATH} hidden />}
      <div className="mt-6 flex flex-wrap items-start gap-x-16 gap-y-10 md:mt-8">
        <Form
          method="post"
          action={CHECKOUT_PATH}
          noValidate
          aria-busy={submitting}
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-10"
          onSubmit={(event) => {
            if (submitting) {
              event.preventDefault();
            }
          }}
        >
          {actionData !== undefined && <FailureSummary failure={actionData} />}
          <input type="hidden" name="cart_id" value={cart.id} />
          <input type="hidden" name="cart_version" value={cart.version} />
          <input type="hidden" name="cart_total" value={cart.total.amount} />
          <Step number="01" title="Kontakt">
            {signedIn ? (
              <div className="flex flex-wrap justify-between gap-4 rounded-xs border border-line bg-surface p-4 preset-zabawki:rounded-md preset-zabawki:border-2 preset-zabawki:border-ink">
                <span>
                  Zamawiasz jako <strong>{email}</strong>
                </span>
                <button
                  type="submit"
                  form="checkout-logout"
                  className="link cursor-pointer text-sm"
                >
                  To nie Ty? Wyloguj się
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xs border border-line bg-surface p-3 preset-zabawki:rounded-md preset-zabawki:border-2 preset-zabawki:border-ink">
                  <span className="text-sm">Masz konto? Koszyk przejdzie razem z Tobą.</span>
                  <Link
                    to={withNext(LOGIN_PATH, CHECKOUT_PATH)}
                    className={buttonClassName({ variant: "secondary", size: "sm" })}
                  >
                    Zaloguj się
                  </Link>
                </div>
                <TextField
                  label="E-mail"
                  id={checkoutFieldId("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  placeholder="jan@przyklad.pl"
                  hint="Tu wyślemy potwierdzenie i status zamówienia."
                  defaultValue={actionData?.values.email}
                  error={actionData?.errors.email}
                />
              </>
            )}
          </Step>
          {signedIn && addresses.length > 0 ? (
            <AddressChoice addresses={addresses} failure={actionData} />
          ) : (
            <Step number="02" title="Adres dostawy">
              <NewAddress failure={actionData} signedIn={signedIn} />
            </Step>
          )}
          <Step number="03" title="Płatność">
            <p className="text-sm text-ink-2">
              Płatność online uruchomimy wkrótce. Zamówienie zostanie przyjęte ze statusem „Oczekuje
              na płatność”, a dane do przelewu wyślemy e-mailem.
            </p>
          </Step>
          <div className="flex flex-col gap-5 border-t border-line pt-6">
            <AcceptTerms links={legal} failure={actionData} />
            <Checkbox
              name={NEWSLETTER_OPT_IN_FIELD}
              defaultChecked={actionData?.values.newsletter ?? false}
              label={NEWSLETTER_OPT_IN_LABEL}
            />
            <Button type="submit" size="lg" disabled={submitting} className="sm:self-start">
              {submitting ? (
                "Składanie zamówienia…"
              ) : (
                <>
                  Zamawiam z obowiązkiem zapłaty
                  <span aria-hidden="true">·</span>
                  <Price money={cart.total} />
                </>
              )}
            </Button>
          </div>
        </Form>
        <aside
          aria-labelledby="checkout-summary"
          className="flex w-full flex-[1_1_320px] flex-col gap-4 md:max-w-100 lg:sticky lg:top-6"
        >
          <h2 id="checkout-summary" className="heading text-h4">
            W zamówieniu
          </h2>
          <ul className="m-0 flex list-none flex-col border-b border-line p-0">
            {cart.items.map((line) => {
              const [image] = sortedImages(line.product?.images);

              return (
                <li key={line.product_id} className="flex gap-3 border-t border-line py-3">
                  <ProductImage src={image?.url} alt="" className="size-14! shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-semibold">{line.name}</span>
                    <span className="mono text-xs text-ink-3">
                      {line.quantity} ×{" "}
                      {line.unit_price === null ? "—" : <Price money={line.unit_price} />}
                    </span>
                    {line.product?.availability === "made_to_order" && (
                      <StockAvailability stock={productStock(line.product)} className="text-xs" />
                    )}
                  </span>
                  <Price money={line.total} className="price shrink-0 text-sm" />
                </li>
              );
            })}
          </ul>
          <OrderTotals subtotal={cart.subtotal} shipping={cart.shipping} total={cart.total} />
        </aside>
      </div>
    </main>
  );
}
