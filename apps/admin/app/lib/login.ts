import { isApiError } from "@multitenant/api-client";

export interface LoginFailure {
  message: string;
  email: string;
  errors: { email?: string; password?: string };
}

const EMAIL = /^[^\s@]+@[^\s@]+$/;

export function parseLogin(
  form: FormData,
): { ok: true; email: string; password: string } | { ok: false; failure: LoginFailure } {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const errors: LoginFailure["errors"] = {};

  if (!EMAIL.test(email)) {
    errors.email = "Podaj poprawny adres e-mail.";
  }

  if (password === "") {
    errors.password = "Podaj hasło.";
  }

  return errors.email === undefined && errors.password === undefined
    ? { ok: true, email, password }
    : { ok: false, failure: { message: "Popraw zaznaczone pola.", email, errors } };
}

function waitLabel(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} s`;
  }

  return `${Math.ceil(seconds / 60)} min`;
}

export function loginFailure(error: unknown, email: string): LoginFailure | null {
  if (isApiError(error, 422)) {
    return { message: "Nieprawidłowy e-mail lub hasło.", email, errors: {} };
  }

  if (isApiError(error, 429)) {
    return {
      message:
        error.retryAfter === null
          ? "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę."
          : `Zbyt wiele prób logowania. Spróbuj ponownie za ${waitLabel(error.retryAfter)}.`,
      email,
      errors: {},
    };
  }

  return null;
}
