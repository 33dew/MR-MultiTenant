import { requiredEnv } from "@multitenant/session/server";
import { createCookie } from "react-router";

import { dropLastItem, type OrderConfirmation, parseConfirmation } from "./confirmation";

const secure = process.env.NODE_ENV === "production";

const cookie = createCookie(secure ? "__Host-shop_order" : "shop_order", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secure,
  secrets: [requiredEnv("SESSION_SECRET")],
  maxAge: 60 * 60,
});

export async function readConfirmation(request: Request): Promise<OrderConfirmation | null> {
  return parseConfirmation(await cookie.parse(request.headers.get("Cookie")));
}

const MAX_COOKIE_BYTES = 4000;

export async function commitConfirmation(confirmation: OrderConfirmation): Promise<string> {
  let fitted = confirmation;
  let header = await cookie.serialize(fitted);

  while (new TextEncoder().encode(header).length > MAX_COOKIE_BYTES && fitted.items.length > 0) {
    fitted = dropLastItem(fitted);
    header = await cookie.serialize(fitted);
  }

  return header;
}

export function clearConfirmation(): Promise<string> {
  return cookie.serialize("", { maxAge: 0 });
}
