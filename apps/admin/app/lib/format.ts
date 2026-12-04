import { ADMIN_LOCALE } from "./admin-data";

const TIME_ZONE = "Europe/Warsaw";

function format(value: string | null, options: Intl.DateTimeFormatOptions): string {
  if (value === null) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(ADMIN_LOCALE, { ...options, timeZone: TIME_ZONE }).format(date);
}

export function formatDateTime(value: string | null): string {
  return format(value, { dateStyle: "medium", timeStyle: "short" });
}

export function formatNumericDateTime(value: string | null): string {
  return format(value, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null): string {
  return format(value, { day: "2-digit", month: "2-digit", year: "numeric" });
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

export function initials(name: string, email: string): string {
  const letters = name
    .split(/\s+/)
    .filter((part) => part !== "")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return letters === "" ? (email[0]?.toUpperCase() ?? "?") : letters;
}
