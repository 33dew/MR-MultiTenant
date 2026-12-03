import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  label: ReactNode;
  type?: "checkbox" | "radio";
}

export function Checkbox({ label, className, type = "checkbox", ...props }: CheckboxProps) {
  return (
    <label
      className={cx(
        "inline-flex items-center gap-2 text-body-sm text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-mute",
        className,
      )}
    >
      <input
        type={type}
        className="size-4 shrink-0 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        {...props}
      />
      {label}
    </label>
  );
}
