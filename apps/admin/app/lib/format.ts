import { ADMIN_LOCALE } from "./admin-data";

export function formatDateTime(value: string | null): string {
  if (value === null) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(ADMIN_LOCALE, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Warsaw",
      }).format(date);
}

export interface PostalAddress {
  full_name: string;
  street: string;
  city: string;
  postal_code: string;
  country_code: string;
  phone?: string | null;
}

export function addressLines(address: PostalAddress): string[] {
  const country =
    new Intl.DisplayNames([ADMIN_LOCALE], { type: "region" }).of(address.country_code) ??
    address.country_code;

  return [
    address.full_name,
    address.street,
    `${address.postal_code} ${address.city}`,
    country,
    ...(address.phone === null || address.phone === undefined || address.phone === ""
      ? []
      : [`tel. ${address.phone}`]),
  ];
}
