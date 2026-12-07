import { isApiError, isConflict, type Schemas } from "@multitenant/api-client";
import { tooManyAttemptsMessage } from "@multitenant/session";

import { newsletterConsent, newsletterOptIn } from "~/newsletter/newsletter";

import { type AddressField, type AddressValues, addressErrors, readAddress } from "./address";

export type CheckoutRequest = Schemas["CheckoutRequest"];
export type CheckoutField = "email" | "phone" | "address_id" | "accept_terms" | AddressField;

export const NEW_ADDRESS = "new";

export interface CheckoutValues extends AddressValues {
  email: string;
  phone: string;
  address_id: string;
  save_address: boolean;
  accept_terms: boolean;
  newsletter: boolean;
}

export interface AcceptedDocuments {
  termsId: number | null;
  privacyId: number | null;
}

export interface CheckoutFailure {
  message: string;
  errors: Partial<Record<CheckoutField, string>>;
  values: CheckoutValues;
  cartChanged: boolean;
}

export type CheckoutChoice =
  | { kind: "saved"; addressId: number }
  | { kind: "address"; address: AddressValues; phone: string | null; save: boolean };

export interface Checkout {
  email: string;
  choice: CheckoutChoice;
  acceptTerms: boolean;
  acceptedDocuments: AcceptedDocuments;
  newsletter: boolean;
}

export interface CheckoutContext {
  accountEmail: string | null;
  savedAddressIds: readonly number[];
  requiresAcceptance: boolean;
}

type Parsed = { ok: true; checkout: Checkout } | { ok: false; failure: CheckoutFailure };

export const INVALID_CHECKOUT = "Popraw zaznaczone pola i spróbuj ponownie.";
export const ACCEPT_TERMS_REQUIRED =
  "Zaakceptuj regulamin i politykę prywatności, aby złożyć zamówienie.";
export const LEGAL_CHANGED =
  "Regulamin lub polityka prywatności zmieniły się w trakcie składania zamówienia. Zapoznaj się z aktualną wersją i zaakceptuj ją ponownie.";
export const CART_CHANGED =
  "Koszyk zmienił się w trakcie składania zamówienia: część produktów jest niedostępna albo w magazynie zostało ich mniej. Sprawdź koszyk i spróbuj ponownie.";
export const CHECKOUT_UNAVAILABLE =
  "Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę. Jeśli problem się powtarza, skontaktuj się z nami.";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{6,32}$/;

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value.trim() : "";
}

export function readCheckoutValues(form: FormData): CheckoutValues {
  return {
    ...readAddress(form),
    email: text(form, "email").toLowerCase(),
    phone: text(form, "phone"),
    address_id: text(form, "address_id"),
    save_address: form.get("save_address") === "on",
    accept_terms: form.get("accept_terms") === "on",
    newsletter: newsletterOptIn(form),
  };
}

function documentId(form: FormData, name: string): number | null {
  const value = text(form, name);

  return /^[1-9][0-9]{0,9}$/.test(value) ? Number(value) : null;
}

export function readAcceptedDocuments(form: FormData): AcceptedDocuments {
  return {
    termsId: documentId(form, "accepted_terms_id"),
    privacyId: documentId(form, "accepted_privacy_id"),
  };
}

function emailError(email: string): string | undefined {
  if (email === "") {
    return "Podaj adres e-mail.";
  }

  return EMAIL.test(email) && email.length <= 255 ? undefined : "Podaj poprawny adres e-mail.";
}

function savedAddressId(value: string, saved: readonly number[]): number | null {
  const id = Number(value);

  return /^\d+$/.test(value) && saved.includes(id) ? id : null;
}

export function parseCheckout(form: FormData, context: CheckoutContext): Parsed {
  const values = readCheckoutValues(form);
  const errors: Partial<Record<CheckoutField, string>> = {};
  const email = context.accountEmail ?? values.email;
  const signedIn = context.accountEmail !== null;
  const usesNewAddress =
    !signedIn || context.savedAddressIds.length === 0 || values.address_id === NEW_ADDRESS;
  const acceptTerms = context.requiresAcceptance && values.accept_terms;
  const acceptedDocuments = readAcceptedDocuments(form);
  const { newsletter } = values;

  if (context.requiresAcceptance && !values.accept_terms) {
    errors.accept_terms = ACCEPT_TERMS_REQUIRED;
  }

  if (!signedIn) {
    const error = emailError(values.email);

    if (error !== undefined) {
      errors.email = error;
    }
  }

  if (!usesNewAddress) {
    const addressId = savedAddressId(values.address_id, context.savedAddressIds);

    if (addressId === null) {
      errors.address_id = "Wybierz adres dostawy.";
    } else if (Object.keys(errors).length === 0) {
      return {
        ok: true,
        checkout: {
          email,
          choice: { kind: "saved", addressId },
          acceptTerms,
          acceptedDocuments,
          newsletter,
        },
      };
    }

    return {
      ok: false,
      failure: { message: INVALID_CHECKOUT, errors, values, cartChanged: false },
    };
  }

  Object.assign(errors, addressErrors(values));

  if (values.phone !== "" && !PHONE.test(values.phone)) {
    errors.phone = "Podaj poprawny numer telefonu, np. +48 600 100 200.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      failure: { message: INVALID_CHECKOUT, errors, values, cartChanged: false },
    };
  }

  return {
    ok: true,
    checkout: {
      email,
      choice: {
        kind: "address",
        address: {
          full_name: values.full_name,
          street: values.street,
          city: values.city,
          postal_code: values.postal_code,
          country_code: values.country_code,
        },
        phone: values.phone === "" ? null : values.phone,
        save: signedIn && values.save_address,
      },
      acceptTerms,
      acceptedDocuments,
      newsletter,
    },
  };
}

export const CART_CHANGED_SINCE_OPENED =
  "Koszyk zmienił się od otwarcia tej strony, na przykład w innej karcie. Sprawdź podsumowanie poniżej i złóż zamówienie ponownie.";

export function checkoutRequest(
  cart: { id: string; version: number | null },
  { email, choice, acceptTerms, acceptedDocuments, newsletter }: Checkout,
): CheckoutRequest {
  const base = {
    cart_id: cart.id,
    cart_version: cart.version,
    email,
    accept_terms: acceptTerms,
    ...(acceptTerms
      ? {
          accepted_terms_id: acceptedDocuments.termsId,
          accepted_privacy_id: acceptedDocuments.privacyId,
        }
      : {}),
    ...newsletterConsent(newsletter),
  };

  return choice.kind === "saved"
    ? { ...base, address_id: choice.addressId }
    : { ...base, shipping_address: { ...choice.address, phone: choice.phone } };
}

function fieldOf(key: string): CheckoutField | null {
  const field = key.startsWith("shipping_address.") ? key.slice("shipping_address.".length) : key;

  switch (field) {
    case "email":
    case "phone":
    case "address_id":
    case "accept_terms":
    case "full_name":
    case "street":
    case "city":
    case "postal_code":
    case "country_code":
      return field;
    default:
      return null;
  }
}

export function checkoutFailure(error: unknown, values: CheckoutValues): CheckoutFailure | null {
  if (isApiError(error, 429)) {
    return {
      message: tooManyAttemptsMessage(error.retryAfter),
      errors: {},
      values,
      cartChanged: false,
    };
  }

  if (isConflict(error, "cart_changed")) {
    return { message: CART_CHANGED_SINCE_OPENED, errors: {}, values, cartChanged: true };
  }

  if (isConflict(error, "legal_acceptance_outdated")) {
    return {
      message: LEGAL_CHANGED,
      errors: { accept_terms: LEGAL_CHANGED },
      values: { ...values, accept_terms: false },
      cartChanged: false,
    };
  }

  if (isConflict(error)) {
    return { message: error.message, errors: {}, values, cartChanged: false };
  }

  if (!isApiError(error, 422)) {
    return null;
  }

  const errors: Partial<Record<CheckoutField, string>> = {};
  let cartChanged = false;

  for (const [key, messages] of Object.entries(error.validationErrors)) {
    if (key === "cart_id" || key.startsWith("items.")) {
      cartChanged = true;
      continue;
    }

    const field = fieldOf(key);
    const [message] = messages;

    if (field !== null && message !== undefined) {
      errors[field] = message;
    }
  }

  return {
    message: cartChanged ? CART_CHANGED : INVALID_CHECKOUT,
    errors,
    values,
    cartChanged,
  };
}

const fieldLabels: Record<CheckoutField, string> = {
  email: "E-mail",
  full_name: "Imię i nazwisko",
  street: "Ulica i numer",
  postal_code: "Kod pocztowy",
  city: "Miejscowość",
  country_code: "Kraj",
  phone: "Telefon",
  address_id: "Adres dostawy",
  accept_terms: "Regulamin i polityka prywatności",
};

export function checkoutFieldId(field: CheckoutField): string {
  return `checkout-${field}`;
}

export function errorSummary(
  errors: Partial<Record<CheckoutField, string>>,
): Array<{ field: CheckoutField; label: string; href: string }> {
  return (Object.keys(fieldLabels) as CheckoutField[])
    .filter((field) => errors[field] !== undefined)
    .map((field) => ({ field, label: fieldLabels[field], href: `#${checkoutFieldId(field)}` }));
}
