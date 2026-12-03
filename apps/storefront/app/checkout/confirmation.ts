import type { Money, Schemas } from "@multitenant/api-client";

import type { ShippingAddress } from "./address";

export type Order = Schemas["OrderResource"];

export const CONFIRMATION_PATH = "/zamowienie/potwierdzenie";
export const MAX_CONFIRMATION_ITEMS = 10;
const MAX_NAME_LENGTH = 80;

export interface ConfirmationItem {
  id: number;
  name: string;
  quantity: number;
  total: Money;
}

export interface OrderConfirmation {
  number: string;
  email: string;
  placedAt: string;
  subtotal: Money;
  shipping: Money;
  total: Money;
  address: ShippingAddress;
  items: ConfirmationItem[];
  moreItems: number;
}

function shortened(name: string): string {
  return name.length <= MAX_NAME_LENGTH ? name : `${name.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…`;
}

export function toConfirmation(order: Order): OrderConfirmation {
  const items = order.items ?? [];

  return {
    number: order.number,
    email: order.email,
    placedAt: order.placed_at,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    address: order.shipping_address,
    items: items
      .slice(0, MAX_CONFIRMATION_ITEMS)
      .map(({ id, name, quantity, total }) => ({ id, name: shortened(name), quantity, total })),
    moreItems: Math.max(0, items.length - MAX_CONFIRMATION_ITEMS),
  };
}

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function string(value: unknown, key: string): string | null {
  const found = field(value, key);

  return typeof found === "string" ? found : null;
}

function integer(value: unknown, key: string): number | null {
  const found = field(value, key);

  return typeof found === "number" && Number.isSafeInteger(found) ? found : null;
}

function money(value: unknown): Money | null {
  const amount = integer(value, "amount");
  const currency = string(value, "currency");

  return amount !== null && (currency === "PLN" || currency === "EUR" || currency === "USD")
    ? { amount, currency }
    : null;
}

function address(value: unknown): ShippingAddress | null {
  const full_name = string(value, "full_name");
  const street = string(value, "street");
  const city = string(value, "city");
  const postal_code = string(value, "postal_code");
  const country_code = string(value, "country_code");
  const phone = field(value, "phone");

  if (
    full_name === null ||
    street === null ||
    city === null ||
    postal_code === null ||
    country_code === null ||
    (phone !== null && typeof phone !== "string")
  ) {
    return null;
  }

  return { full_name, street, city, postal_code, country_code, phone };
}

function item(value: unknown): ConfirmationItem | null {
  const id = integer(value, "id");
  const name = string(value, "name");
  const quantity = integer(value, "quantity");
  const total = money(field(value, "total"));

  return id === null || name === null || quantity === null || total === null
    ? null
    : { id, name, quantity, total };
}

export function parseConfirmation(value: unknown): OrderConfirmation | null {
  const number = string(value, "number");
  const email = string(value, "email");
  const placedAt = string(value, "placedAt");
  const subtotal = money(field(value, "subtotal"));
  const shipping = money(field(value, "shipping"));
  const total = money(field(value, "total"));
  const shippingAddress = address(field(value, "address"));
  const moreItems = integer(value, "moreItems");
  const rawItems = field(value, "items");

  if (
    number === null ||
    email === null ||
    placedAt === null ||
    subtotal === null ||
    shipping === null ||
    total === null ||
    shippingAddress === null ||
    moreItems === null ||
    !Array.isArray(rawItems)
  ) {
    return null;
  }

  const items = rawItems.map(item);

  if (items.some((entry) => entry === null)) {
    return null;
  }

  return {
    number,
    email,
    placedAt,
    subtotal,
    shipping,
    total,
    address: shippingAddress,
    items: items.filter((entry): entry is ConfirmationItem => entry !== null),
    moreItems,
  };
}

export function dropLastItem(confirmation: OrderConfirmation): OrderConfirmation {
  return confirmation.items.length === 0
    ? confirmation
    : {
        ...confirmation,
        items: confirmation.items.slice(0, -1),
        moreItems: confirmation.moreItems + 1,
      };
}
