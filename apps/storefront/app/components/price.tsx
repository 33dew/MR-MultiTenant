import type { Money } from "@multitenant/api-client";
import { cx, formatMoney } from "@multitenant/ui";

import { useStorefront } from "~/store/use-storefront";

export interface PriceProps {
  money: Money | null;
  className?: string;
}

export function Price({ money, className }: PriceProps) {
  const store = useStorefront();

  if (money === null) {
    return <span className={cx("text-ink-mute", className)}>Cena na zapytanie</span>;
  }

  return <span className={cx("tabular-nums", className)}>{formatMoney(money, store.locale)}</span>;
}
