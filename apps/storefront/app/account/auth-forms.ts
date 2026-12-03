import { isApiError } from "@multitenant/api-client";
import { tooManyAttemptsMessage } from "@multitenant/session";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_BYTES = 72;
export const MAX_NAME_LENGTH = 100;

export type LoginField = "email" | "password";
export type RegistrationField = "first_name" | "last_name" | LoginField;

export interface AuthFailure<Field extends string> {
  message: string;
  errors: Partial<Record<Field, string>>;
  values: Partial<Record<Exclude<Field, "password">, string>>;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  first_name: string;
  last_name: string;
}

type Parsed<Payload, Field extends string> =
  | { ok: true; payload: Payload }
  | { ok: false; failure: AuthFailure<Field> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_FORM = "Popraw zaznaczone pola i spróbuj ponownie.";
const WRONG_CREDENTIALS = "Nieprawidłowy e-mail lub hasło.";
const EMAIL_TAKEN = "Konto z tym adresem e-mail już istnieje. Zaloguj się albo użyj innego adresu.";
const WEAK_PASSWORD =
  "Hasło nie spełnia wymagań. Użyj co najmniej 10 znaków, w tym małych i wielkich liter oraz cyfr.";
const LEAKED_PASSWORD = "To hasło pojawiło się w wycieku danych. Wybierz inne.";

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value.trim() : "";
}

function password(form: FormData): string {
  const value = form.get("password");

  return typeof value === "string" ? value : "";
}

function emailError(email: string): string | undefined {
  if (email === "") {
    return "Podaj adres e-mail.";
  }

  return EMAIL.test(email) && email.length <= 255 ? undefined : "Podaj poprawny adres e-mail.";
}

function nameError(value: string, label: string): string | undefined {
  if (value === "") {
    return `Podaj ${label}.`;
  }

  return value.length > MAX_NAME_LENGTH
    ? `${label.charAt(0).toUpperCase()}${label.slice(1)} może mieć najwyżej ${MAX_NAME_LENGTH} znaków.`
    : undefined;
}

function newPasswordError(value: string): string | undefined {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków.`;
  }

  return new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES
    ? "Hasło jest za długie."
    : undefined;
}

function collect<Field extends string>(
  checks: ReadonlyArray<readonly [Field, string | undefined]>,
): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};

  for (const [field, message] of checks) {
    if (message !== undefined) {
      errors[field] = message;
    }
  }

  return errors;
}

export function parseLogin(form: FormData): Parsed<Credentials, LoginField> {
  const email = text(form, "email").toLowerCase();
  const secret = password(form);
  const errors = collect<LoginField>([
    ["email", emailError(email)],
    ["password", secret === "" ? "Podaj hasło." : undefined],
  ]);

  return Object.keys(errors).length === 0
    ? { ok: true, payload: { email, password: secret } }
    : { ok: false, failure: { message: INVALID_FORM, errors, values: { email } } };
}

export function parseRegistration(form: FormData): Parsed<Registration, RegistrationField> {
  const values = {
    first_name: text(form, "first_name"),
    last_name: text(form, "last_name"),
    email: text(form, "email").toLowerCase(),
  };
  const secret = password(form);
  const errors = collect<RegistrationField>([
    ["first_name", nameError(values.first_name, "imię")],
    ["last_name", nameError(values.last_name, "nazwisko")],
    ["email", emailError(values.email)],
    ["password", newPasswordError(secret)],
  ]);

  return Object.keys(errors).length === 0
    ? { ok: true, payload: { ...values, password: secret } }
    : { ok: false, failure: { message: INVALID_FORM, errors, values } };
}

export function loginFailure(
  error: unknown,
  values: AuthFailure<LoginField>["values"],
): AuthFailure<LoginField> | null {
  if (isApiError(error, 422)) {
    return { message: WRONG_CREDENTIALS, errors: {}, values };
  }

  if (isApiError(error, 429)) {
    return { message: tooManyAttemptsMessage(error.retryAfter), errors: {}, values };
  }

  return null;
}

function registrationFieldError(field: RegistrationField, messages: readonly string[]): string {
  const joined = messages.join(" ");

  switch (field) {
    case "email":
      return /taken/i.test(joined) ? EMAIL_TAKEN : "Podaj poprawny adres e-mail.";
    case "password":
      return /leak|compromised/i.test(joined) ? LEAKED_PASSWORD : WEAK_PASSWORD;
    case "first_name":
      return `Podaj imię (najwyżej ${MAX_NAME_LENGTH} znaków).`;
    case "last_name":
      return `Podaj nazwisko (najwyżej ${MAX_NAME_LENGTH} znaków).`;
  }
}

const REGISTRATION_FIELDS: readonly RegistrationField[] = [
  "first_name",
  "last_name",
  "email",
  "password",
];

export function registrationFailure(
  error: unknown,
  values: AuthFailure<RegistrationField>["values"],
): AuthFailure<RegistrationField> | null {
  if (isApiError(error, 429)) {
    return { message: tooManyAttemptsMessage(error.retryAfter), errors: {}, values };
  }

  if (!isApiError(error, 422)) {
    return null;
  }

  const errors: Partial<Record<RegistrationField, string>> = {};

  for (const field of REGISTRATION_FIELDS) {
    const messages = error.validationErrors[field] ?? [];

    if (messages.length > 0) {
      errors[field] = registrationFieldError(field, messages);
    }
  }

  return {
    message:
      errors.email === EMAIL_TAKEN && Object.keys(errors).length === 1 ? EMAIL_TAKEN : INVALID_FORM,
    errors,
    values,
  };
}
