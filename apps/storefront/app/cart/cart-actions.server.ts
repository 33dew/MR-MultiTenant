import { ApiError, ApiUnavailableError, isApiError } from "@multitenant/api-client";
import { data } from "react-router";

import { CART_UNAVAILABLE, cartFailureMessage, parseProductId, parseQuantity } from "./cart";
import type { CartSession } from "./cart-session.server";

export type CartIntent = "add" | "update" | "remove";

export type CartActionResult =
  | { ok: true; intent: CartIntent; productId: number; itemsCount: number }
  | { ok: false; intent: CartIntent | null; productId: number | null; message: string };

function intentOf(value: FormDataEntryValue | null): CartIntent | null {
  return value === "add" || value === "update" || value === "remove" ? value : null;
}

export async function changeCart(cart: CartSession, form: FormData): Promise<CartActionResult> {
  const intent = intentOf(form.get("intent"));
  const productId = parseProductId(form.get("product_id"));
  const quantity = intent === "remove" ? 1 : parseQuantity(form.get("quantity"));

  if (intent === null || productId === null) {
    return { ok: false, intent, productId, message: "Nieprawidłowe żądanie." };
  }

  if (quantity === null) {
    return { ok: false, intent, productId, message: "Podaj ilość od 1 do 99." };
  }

  try {
    const updated =
      intent === "add"
        ? await cart.add(productId, quantity)
        : intent === "update"
          ? await cart.update(productId, quantity)
          : await cart.remove(productId);

    return { ok: true, intent, productId, itemsCount: updated?.items_count ?? 0 };
  } catch (error) {
    if (isApiError(error, 401)) {
      throw data(null, { status: 401, statusText: "Unauthorized" });
    }

    const message = cartFailureMessage(error);

    if (message !== null) {
      return { ok: false, intent, productId, message };
    }

    if (error instanceof ApiError || error instanceof ApiUnavailableError) {
      return { ok: false, intent, productId, message: CART_UNAVAILABLE };
    }

    throw error;
  }
}
