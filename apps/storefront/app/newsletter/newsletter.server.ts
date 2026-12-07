import { isApiError, unwrap } from "@multitenant/api-client";
import { tooManyAttemptsMessage } from "@multitenant/session";

import type { StorefrontApi } from "~/lib/api.server";

export type NewsletterRequestResult =
  | { ok: true }
  | { ok: false; error: string; status: 422 | 429 };

export async function requestNewsletter(
  api: StorefrontApi,
  email: string,
  honeypot: string,
  signal: AbortSignal,
): Promise<NewsletterRequestResult> {
  try {
    await unwrap(
      api.POST("/v1/newsletter/subscriptions", {
        body: {
          email,
          consent: true,
          website: honeypot === "" ? null : honeypot,
        },
        signal,
      }),
    );

    return { ok: true };
  } catch (error) {
    if (isApiError(error, 422)) {
      return { ok: false, error: "Podaj poprawny adres e-mail.", status: 422 };
    }

    if (isApiError(error, 429)) {
      return { ok: false, error: tooManyAttemptsMessage(error.retryAfter), status: 429 };
    }

    throw error;
  }
}

async function withToken<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (isApiError(error, 404) || isApiError(error, 422)) {
      return null;
    }

    throw error;
  }
}

export async function newsletterConsentOf(
  api: StorefrontApi,
  token: string,
  signal: AbortSignal,
): Promise<string | null> {
  const result = await withToken(
    unwrap(api.POST("/v1/newsletter/consent", { body: { token }, signal })),
  );

  return result === null ? null : result.data.text;
}

export async function confirmNewsletter(
  api: StorefrontApi,
  token: string,
  signal: AbortSignal,
): Promise<boolean> {
  const result = await withToken(
    unwrap(api.POST("/v1/newsletter/confirm", { body: { token }, signal })),
  );

  return result !== null;
}

export async function unsubscribeNewsletter(
  api: StorefrontApi,
  token: string,
  signal: AbortSignal,
): Promise<boolean> {
  const result = await withToken(
    unwrap(api.POST("/v1/newsletter/unsubscribe", { body: { token }, signal })),
  );

  return result !== null;
}
