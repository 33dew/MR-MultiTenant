import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  label: ReactNode;
  type?: "checkbox" | "radio";
  labelClassName?: string;
}

export const checkControlClassName = "mt-px size-5 shrink-0 cursor-pointer accent-ink admin:size-4";

export function Checkbox({
  label,
  className,
  labelClassName,
  type = "checkbox",
  ...props
}: CheckboxProps) {
  return (
    <label
      className={cx(
        "flex cursor-pointer items-start gap-2.5 text-[0.9375rem] text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-3 admin:text-[0.8125rem]",
        className,
      )}
    >
      <input type={type} className={checkControlClassName} {...props} />
      <span className={labelClassName}>{label}</span>
    </label>
  );
}
