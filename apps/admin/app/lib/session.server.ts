import {
  createTokenSessionStorage,
  requiredEnv,
  type TokenSession,
} from "@multitenant/session/server";
import { createCookie } from "react-router";

import type { Flash } from "./flash";

export type AdminSession = TokenSession<Flash>;

const storage = createTokenSessionStorage<Flash>({
  name: "admin_session",
  secret: requiredEnv("SESSION_SECRET"),
  purpose: "admin-session",
  maxAge: 60 * 60 * 12,
});

export const { sessionFrom, commitSession, destroySession, tokenOf, signIn } = storage;

const storeScopeCookie = createCookie(storage.cookieName("admin_store"), storage.cookieOptions);

export async function storeScopeFrom(request: Request): Promise<number | null> {
  const value: unknown = await storeScopeCookie.parse(request.headers.get("Cookie"));

  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

export function commitStoreScope(storeId: number | null): Promise<string> {
  return storeId === null
    ? storeScopeCookie.serialize("", { maxAge: 0 })
    : storeScopeCookie.serialize(storeId);
}
