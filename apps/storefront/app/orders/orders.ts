import { ACCOUNT_PATH } from "~/account/paths";

export const ACCOUNT_ORDERS_PATH = `${ACCOUNT_PATH}/zamowienia`;
export const ACCOUNT_ADDRESSES_PATH = `${ACCOUNT_PATH}/adresy`;

export function accountOrderHref(number: string): string {
  return `${ACCOUNT_ORDERS_PATH}/${encodeURIComponent(number)}`;
}

export function formatDateTime(value: string | null, locale: string): string | null {
  if (value === null) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Warsaw",
      }).format(date);
}
