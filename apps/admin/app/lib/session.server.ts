import {
  type CookieOptions,
  createCookie,
  createCookieSessionStorage,
  type Session,
} from "react-router";

import { requiredEnv } from "./env.server";
import type { Flash } from "./flash";
import { createSealer } from "./seal.server";

interface SessionData {
  token: string;
}

interface FlashData {
  flash: Flash;
}

export type AdminSession = Session<SessionData, FlashData>;

const secret = requiredEnv("SESSION_SECRET");
const sealer = createSealer(secret);

const cookieOptions: CookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  secrets: [secret],
  maxAge: 60 * 60 * 12,
};

export const { getSession, commitSession, destroySession } = createCookieSessionStorage<
  SessionData,
  FlashData
>({ cookie: { name: "__admin_session", ...cookieOptions } });

const storeScopeCookie = createCookie("__admin_store", cookieOptions);

export async function storeScopeFrom(request: Request): Promise<number | null> {
  const value: unknown = await storeScopeCookie.parse(request.headers.get("Cookie"));

  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

export function commitStoreScope(storeId: number | null): Promise<string> {
  return storeId === null
    ? storeScopeCookie.serialize("", { maxAge: 0 })
    : storeScopeCookie.serialize(storeId);
}

export function sessionFrom(request: Request): Promise<AdminSession> {
  return getSession(request.headers.get("Cookie"));
}

export function tokenOf(session: AdminSession): string | null {
  const sealed = session.get("token");

  return sealed === undefined ? null : sealer.open(sealed);
}

export function signIn(session: AdminSession, token: string): void {
  session.set("token", sealer.seal(token));
}
