import {
  type CookieOptions,
  createCookie,
  createCookieSessionStorage,
  type Session,
} from "react-router";

import { createSealer } from "./seal";

export interface TokenSessionData {
  token: string;
}

export interface FlashData<Flash> {
  flash: Flash;
}

export type TokenSession<Flash> = Session<TokenSessionData, FlashData<Flash>>;

export interface TokenSessionOptions {
  name: string;
  secret: string;
  purpose: string;
  maxAge: number;
  secure?: boolean;
}

export interface TokenSessionStorage<Flash> {
  cookieName: (name: string) => string;
  cookieOptions: CookieOptions;
  sessionFrom: (request: Request) => Promise<TokenSession<Flash>>;
  commitSession: (session: TokenSession<Flash>) => Promise<string>;
  destroySession: (session: TokenSession<Flash>) => Promise<string>;
  tokenOf: (session: TokenSession<Flash>, audience?: string) => string | null;
  signIn: (session: TokenSession<Flash>, token: string, audience?: string) => void;
}

export function createTokenSessionStorage<Flash = never>({
  name,
  secret,
  purpose,
  maxAge,
  secure = process.env.NODE_ENV === "production",
}: TokenSessionOptions): TokenSessionStorage<Flash> {
  const sealer = createSealer(secret, purpose);
  const cookieName = (base: string) => (secure ? `__Host-${base}` : base);
  const cookieOptions: CookieOptions = {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure,
    secrets: [secret],
    maxAge,
  };
  const storage = createCookieSessionStorage<TokenSessionData, FlashData<Flash>>({
    cookie: { name: cookieName(name), ...cookieOptions },
  });

  return {
    cookieName,
    cookieOptions,
    sessionFrom: (request) => storage.getSession(request.headers.get("Cookie")),
    commitSession: (session) => storage.commitSession(session),
    destroySession: (session) => storage.destroySession(session),
    tokenOf(session, audience = "") {
      const sealed = session.get("token");

      return sealed === undefined ? null : sealer.open(sealed, audience);
    },
    signIn(session, token, audience = "") {
      session.set("token", sealer.seal(token, audience));
    },
  };
}

export interface FlashCookie<Flash> {
  read: (request: Request) => Promise<Flash | null>;
  commit: (flash: Flash | null) => Promise<string>;
}

export function createFlashCookie<Flash>(
  storage: Pick<TokenSessionStorage<Flash>, "cookieName" | "cookieOptions">,
  name: string,
  parse: (value: unknown) => Flash | null,
): FlashCookie<Flash> {
  const cookie = createCookie(storage.cookieName(name), { ...storage.cookieOptions, maxAge: 60 });

  return {
    async read(request) {
      return parse(await cookie.parse(request.headers.get("Cookie")));
    },
    commit(flash) {
      return flash === null ? cookie.serialize("", { maxAge: 0 }) : cookie.serialize(flash);
    },
  };
}
