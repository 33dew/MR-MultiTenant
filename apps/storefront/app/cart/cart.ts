import { isApiError, type Schemas } from "@multitenant/api-client";

import type { ProductSummary } from "~/catalogue/product";

export type Cart = Schemas["CartResource"];
export type CartLine = Schemas["CartLineResource"];
export type LineProblem = Schemas["LineProblem"];

export const CART_PATH = "/koszyk";
export const CHECKOUT_PATH = "/zamowienie";
export const MAX_LINE_QUANTITY = 99;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const lineProblems: Record<LineProblem, { label: string; description: string }> = {
  unavailable: {
    label: "Niedostępny",
    description: "Ten produkt nie jest już sprzedawany w sklepie. Usuń go z koszyka.",
  },
  insufficient_stock: {
    label: "Za mało sztuk",
    description: "W magazynie jest mniej sztuk, niż masz w koszyku. Zmniejsz ilość.",
  },
};

export function isCartId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export interface StoredCart {
  id: string | null;
  key: string | null;
}

const NO_STORED_CART: StoredCart = { id: null, key: null };

export function parseCartCookie(value: unknown, host: string): StoredCart {
  if (typeof value !== "object" || value === null || Reflect.get(value, "host") !== host) {
    return NO_STORED_CART;
  }

  const id: unknown = Reflect.get(value, "id");
  const key: unknown = Reflect.get(value, "key");

  return { id: isCartId(id) ? id : null, key: isCartId(key) ? key : null };
}

export function maxQuantity(
  product: Pick<ProductSummary, "availability" | "stock_quantity">,
): number {
  if (product.availability === "out_of_stock") {
    return 0;
  }

  return product.stock_quantity === null
    ? MAX_LINE_QUANTITY
    : Math.max(0, Math.min(MAX_LINE_QUANTITY, product.stock_quantity));
}

export function parseQuantity(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || !/^\d{1,3}$/.test(value.trim())) {
    return null;
  }

  const quantity = Number(value.trim());

  return quantity >= 1 && quantity <= MAX_LINE_QUANTITY ? quantity : null;
}

export function parseProductId(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function problemLines(cart: Pick<Cart, "items">): CartLine[] {
  return cart.items.filter((line) => line.problem !== null);
}

export function canCheckOut(cart: Pick<Cart, "items">): boolean {
  return cart.items.length > 0 && problemLines(cart).length === 0;
}

export type MergeStep =
  | { kind: "add"; productId: number; quantity: number }
  | { kind: "set"; productId: number; quantity: number };

export function mergePlan(guest: Pick<Cart, "items">, target: Pick<Cart, "items">): MergeStep[] {
  const steps: MergeStep[] = [];

  for (const line of guest.items) {
    if (line.problem !== null || line.product === null) {
      continue;
    }

    const cap = maxQuantity(line.product);
    const existing = target.items.find((item) => item.product_id === line.product_id);

    if (existing === undefined) {
      const quantity = Math.min(line.quantity, cap);

      if (quantity > 0) {
        steps.push({ kind: "add", productId: line.product_id, quantity });
      }

      continue;
    }

    const quantity = Math.min(existing.quantity + line.quantity, cap);

    if (quantity > existing.quantity) {
      steps.push({ kind: "set", productId: line.product_id, quantity });
    }
  }

  return steps;
}

export function claimNotice(result: { moved: number; failed: number } | null): string {
  if (result === null) {
    return "";
  }

  if (result.failed > 0) {
    return " Nie wszystkie produkty z koszyka udało się przenieść na konto. Sprawdź koszyk.";
  }

  return result.moved > 0 ? " Produkty z koszyka czekają na Ciebie." : "";
}

export const CART_UNAVAILABLE = "Nie udało się zaktualizować koszyka. Spróbuj ponownie za chwilę.";

export function cartFailureMessage(error: unknown): string | null {
  if (isApiError(error, 422)) {
    const [message] = [
      ...(error.validationErrors.quantity ?? []),
      ...(error.validationErrors.product_id ?? []),
    ];

    return message ?? error.message;
  }

  if (isApiError(error, 409) || isApiError(error, 429)) {
    return error.message;
  }

  return null;
}

export function parseCartVersion(value: FormDataEntryValue | null): number | null {
  return typeof value === "string" && /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export function matchesDisplayedCart(
  current: Pick<Cart, "id" | "version" | "total"> | null,
  form: FormData,
): boolean {
  const version = parseCartVersion(form.get("cart_version"));

  if (version === null) {
    return false;
  }

  return (
    current === null ||
    (form.get("cart_id") === current.id &&
      version === current.version &&
      form.get("cart_total") === String(current.total.amount))
  );
}
