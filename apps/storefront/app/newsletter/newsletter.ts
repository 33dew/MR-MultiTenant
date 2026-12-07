import {
  NEWSLETTER_CONSENT_TEXT,
  NEWSLETTER_HONEYPOT_FIELD,
  NEWSLETTER_PATH,
} from "@multitenant/blocks";
import { safeNextPath } from "@multitenant/session";

export const NEWSLETTER_CONFIRM_PATH = `${NEWSLETTER_PATH}/potwierdz`;
export const NEWSLETTER_UNSUBSCRIBE_PATH = `${NEWSLETTER_PATH}/wypisz`;
export const NEWSLETTER_ONE_CLICK_PATH = `${NEWSLETTER_UNSUBSCRIBE_PATH}/jednym-kliknieciem`;
export const NEWSLETTER_INLINE_FIELD = "inline";
export const NEWSLETTER_OPT_IN_FIELD = "newsletter";
export const NEWSLETTER_OPT_IN_LABEL = NEWSLETTER_CONSENT_TEXT;

export const NEWSLETTER_REQUESTED =
  "Dziękujemy! Sprawdź skrzynkę i potwierdź zapis linkiem z wiadomości. Jeśli ten adres jest już zapisany, nie musisz nic robić.";
export const NEWSLETTER_CONFIRMED = "Zapis potwierdzony. Dziękujemy!";
export const NEWSLETTER_UNSUBSCRIBED = "Wypisaliśmy Cię z newslettera.";
export const NEWSLETTER_INVALID_LINK =
  "Link jest nieprawidłowy albo wygasł. Zapisz się ponownie, a wyślemy nowy link.";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN = /^[A-Za-z0-9.]{1,128}$/;

export type NewsletterSignup =
  | { ok: true; email: string; honeypot: string; inline: boolean }
  | { ok: false; email: string; error: string; inline: boolean };

function text(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value.trim() : "";
}

export function parseNewsletterSignup(form: FormData): NewsletterSignup {
  const email = text(form, "email").toLowerCase();
  const inline = form.get(NEWSLETTER_INLINE_FIELD) === "1";

  if (email === "") {
    return { ok: false, email, error: "Podaj adres e-mail.", inline };
  }

  if (!EMAIL.test(email) || email.length > 255) {
    return { ok: false, email, error: "Podaj poprawny adres e-mail.", inline };
  }

  return { ok: true, email, honeypot: text(form, NEWSLETTER_HONEYPOT_FIELD), inline };
}

export function newsletterToken(value: FormDataEntryValue | string | null): string | null {
  return typeof value === "string" && TOKEN.test(value) ? value : null;
}

export const ONE_CLICK_FIELD = "List-Unsubscribe";
export const ONE_CLICK_VALUE = "One-Click";

export type OneClickUnsubscribe =
  | { ok: true; token: string }
  | { ok: false; status: 400 | 404 | 405 };

export async function readOneClickUnsubscribe(
  request: Request,
  url: URL,
): Promise<OneClickUnsubscribe> {
  if (request.method !== "POST") {
    return { ok: false, status: 405 };
  }

  const form = await request.formData().catch(() => null);

  if (form?.get(ONE_CLICK_FIELD) !== ONE_CLICK_VALUE) {
    return { ok: false, status: 400 };
  }

  const token = newsletterToken(url.searchParams.get("token"));

  return token === null ? { ok: false, status: 404 } : { ok: true, token };
}

export function newsletterOptIn(form: FormData): boolean {
  return form.get(NEWSLETTER_OPT_IN_FIELD) === "on";
}

export function newsletterConsent(optedIn: boolean): { newsletter_consent?: true } {
  return optedIn ? { newsletter_consent: true } : {};
}

function parsedUrl(value: string | null): URL | null {
  if (value === null) {
    return null;
  }

  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function newsletterReturnPath(request: Request, url: URL): string {
  const from = parsedUrl(request.headers.get("Referer"));

  if (from === null || from.origin !== url.origin) {
    return NEWSLETTER_PATH;
  }

  return safeNextPath(`${from.pathname}${from.search}`, {
    blocked: [NEWSLETTER_PATH],
    fallback: NEWSLETTER_PATH,
  });
}
