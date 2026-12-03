export interface Money {
  amount: number;
  currency: string;
}

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let cached = formatters.get(key);

  if (cached === undefined) {
    cached = new Intl.NumberFormat(locale, { style: "currency", currency });
    formatters.set(key, cached);
  }

  return cached;
}

export function minorUnitDigits(currency: string): number {
  return (
    new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

export function formatMoney(money: Money, locale: string): string {
  return formatter(locale, money.currency).format(
    money.amount / 10 ** minorUnitDigits(money.currency),
  );
}
