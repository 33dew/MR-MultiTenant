import { type NextPathOptions, loginHref as sharedLoginHref } from "@multitenant/session";

export const LOGIN_PATH = "/login";

export const nextPathOptions: NextPathOptions = { blocked: [LOGIN_PATH, "/logout"] };

export function loginHref(url: URL): string {
  return sharedLoginHref(url, LOGIN_PATH);
}
