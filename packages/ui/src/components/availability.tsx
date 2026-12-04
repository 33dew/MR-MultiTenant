import type { ComponentProps } from "react";

import { cx } from "../cx";
import { type StockState, stockLabel, stockStatus } from "../stock";

export type AvailabilityStatus = "in" | "low" | "order" | "out";

const statuses: Record<AvailabilityStatus, string> = {
  in: "text-ok before:bg-current",
  low: "text-warn before:bg-current",
  order: "text-accent-text before:bg-transparent before:shadow-[inset_0_0_0_2px_currentColor]",
  out: "text-ink-2 before:h-0.5 before:w-[9px] before:rounded-none before:bg-current",
};

export interface AvailabilityProps extends ComponentProps<"span"> {
  status: AvailabilityStatus;
}

export function Availability({ status, className, ...props }: AvailabilityProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-[7px] text-[0.8125rem] leading-snug font-semibold before:size-2 before:shrink-0 before:rounded-full before:content-['']",
        statuses[status],
        className,
      )}
      {...props}
    />
  );
}

export interface StockAvailabilityProps extends Omit<ComponentProps<"span">, "children"> {
  stock: StockState;
}

export function StockAvailability({ stock, ...props }: StockAvailabilityProps) {
  return (
    <Availability status={stockStatus(stock)} {...props}>
      {stockLabel(stock)}
    </Availability>
  );
}
