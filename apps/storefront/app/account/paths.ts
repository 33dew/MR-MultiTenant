import { loginHref, type NextPathOptions, safeNextPath } from "@multitenant/session";

export const LOGIN_PATH = "/logowanie";
export const REGISTER_PATH = "/rejestracja";
export const LOGOUT_PATH = "/wyloguj";
export const ACCOUNT_PATH = "/konto";

export const nextPathOptions: NextPathOptions = {
  blocked: [LOGIN_PATH, REGISTER_PATH, LOGOUT_PATH],
  fallback: ACCOUNT_PATH,
};

export function customerLoginHref(url: URL): string {
  return loginHref(url, LOGIN_PATH);
}

export function loginLinkFor(pathname: string, search: string): string {
  const next = `${pathname}${search}`;

  return safeNextPath(next, { blocked: nextPathOptions.blocked, fallback: "" }) === ""
    ? LOGIN_PATH
    : customerLoginHref(new URL(next, "http://storefront.invalid"));
}

export function withNext(path: string, next: string | null): string {
  const safe = safeNextPath(next, { blocked: nextPathOptions.blocked, fallback: "" });

  return safe === "" ? path : `${path}?${new URLSearchParams({ next: safe })}`;
}
