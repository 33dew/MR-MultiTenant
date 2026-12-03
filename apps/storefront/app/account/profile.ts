import type { Schemas } from "@multitenant/api-client";

export type Customer = Schemas["CustomerResource"];

export function fullName(customer: Pick<Customer, "first_name" | "last_name">): string {
  return `${customer.first_name} ${customer.last_name}`.trim();
}

export function memberSince(createdAt: string | null, locale: string): string | null {
  if (createdAt === null) {
    return null;
  }

  const date = new Date(createdAt);

  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}
