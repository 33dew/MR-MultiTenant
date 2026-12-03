import {
  createFlashCookie,
  createTokenSessionStorage,
  requiredEnv,
  type TokenSession,
} from "@multitenant/session/server";

import { type Flash, parseFlash } from "~/account/flash";

export type CustomerSession = TokenSession<never>;

const storage = createTokenSessionStorage({
  name: "shop_session",
  secret: requiredEnv("SESSION_SECRET"),
  purpose: "storefront-session",
  maxAge: 60 * 60 * 24 * 30,
});

export const { sessionFrom, commitSession, destroySession, tokenOf, signIn } = storage;

export const flashCookie = createFlashCookie<Flash>(storage, "shop_flash", parseFlash);
