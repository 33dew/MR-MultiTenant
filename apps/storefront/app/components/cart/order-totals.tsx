import type { Money } from "@multitenant/api-client";
import { cx } from "@multitenant/ui";

import { Price } from "~/components/price";

export interface OrderTotalsProps {
  subtotal: Money;
  shipping: Money | null;
  total: Money;
  count?: number;
  className?: string;
}

export function OrderTotals({ subtotal, shipping, total, count, className }: OrderTotalsProps) {
  return (
    <dl className={cx("m-0 flex flex-col gap-2.5 text-[0.9375rem]", className)}>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-2">Produkty{count === undefined ? "" : ` (${count} szt.)`}</dt>
        <dd className="m-0 text-right tabular-nums">
          <Price money={subtotal} />
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-2">Dostawa</dt>
        <dd className="m-0 text-right tabular-nums">
          {shipping === null ? (
            <span className="text-ink-2">w następnym kroku</span>
          ) : shipping.amount === 0 ? (
            "Gratis"
          ) : (
            <Price money={shipping} />
          )}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
        <dt className="font-[650]">Razem</dt>
        <dd className="m-0 text-right">
          <Price money={total} className="price text-[1.375rem]" />
        </dd>
      </div>
    </dl>
  );
}
