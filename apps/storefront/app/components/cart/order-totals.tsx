import type { Money } from "@multitenant/api-client";
import { cx } from "@multitenant/ui";

import { Price } from "~/components/price";

export interface OrderTotalsProps {
  subtotal: Money;
  shipping: Money;
  total: Money;
  className?: string;
}

export function OrderTotals({ subtotal, shipping, total, className }: OrderTotalsProps) {
  return (
    <dl className={cx("flex flex-col gap-3 text-body", className)}>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-secondary">Wartość produktów</dt>
        <dd>
          <Price money={subtotal} />
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-secondary">Dostawa</dt>
        <dd>{shipping.amount === 0 ? "Gratis" : <Price money={shipping} />}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-hairline pt-3 text-body-lg font-medium">
        <dt>Razem</dt>
        <dd>
          <Price money={total} />
        </dd>
      </div>
    </dl>
  );
}
