import type { ComponentProps } from "react";

import { cx } from "../cx";
import { MinusIcon, PlusIcon } from "./icons";

export interface QuantityStepperProps extends ComponentProps<"div"> {
  invalid?: boolean;
  size?: "md" | "lg";
}

export function QuantityStepper({
  invalid = false,
  size = "md",
  className,
  ...props
}: QuantityStepperProps) {
  return (
    <div
      className={cx(
        "inline-flex items-stretch overflow-hidden rounded-xs border bg-surface preset-zabawki:rounded-full preset-zabawki:border-2",
        size === "lg" ? "h-13" : "h-11",
        invalid
          ? "border-err shadow-[inset_0_0_0_1px_var(--err)]"
          : "border-line-strong preset-zabawki:border-ink",
        className,
      )}
      {...props}
    />
  );
}

export interface QuantityButtonProps extends Omit<ComponentProps<"button">, "children"> {
  direction: "decrease" | "increase";
}

export function QuantityButton({
  direction,
  className,
  type = "button",
  ...props
}: QuantityButtonProps) {
  const Icon = direction === "decrease" ? MinusIcon : PlusIcon;

  return (
    <button
      type={type}
      className={cx(
        "flex w-10 cursor-pointer items-center justify-center text-ink hover:bg-sunk disabled:cursor-not-allowed disabled:opacity-35",
        className,
      )}
      {...props}
    >
      <Icon size={16} />
    </button>
  );
}

export function quantityValueClassName(className?: string): string {
  return cx(
    "w-11 border-x border-line bg-transparent text-center text-ink tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
    className,
  );
}

export function QuantityInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={quantityValueClassName(className)} {...props} />;
}
