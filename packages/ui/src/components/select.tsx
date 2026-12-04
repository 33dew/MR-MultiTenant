import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { controlClassName, Field } from "./field";
import { ChevronDownIcon } from "./icons";

export interface SelectProps extends ComponentProps<"select"> {
  invalid?: boolean;
  wrapperClassName?: string;
}

export function Select({ invalid = false, className, wrapperClassName, ...props }: SelectProps) {
  return (
    <span className={cx("relative block", wrapperClassName)}>
      <select
        {...props}
        aria-invalid={invalid || props["aria-invalid"]}
        className={controlClassName(
          invalid,
          cx("h-(--control-h) cursor-pointer appearance-none pr-9 pl-(--control-px)", className),
        )}
      />
      <ChevronDownIcon
        size={16}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink"
      />
    </span>
  );
}

export interface SelectFieldProps extends Omit<SelectProps, "invalid"> {
  label: ReactNode;
  optional?: ReactNode;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
}

export function SelectField({
  label,
  optional,
  hint,
  error,
  hideLabel,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: SelectFieldProps) {
  return (
    <Field
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      id={id}
      className={className}
      aria-describedby={describedBy}
    >
      {(control) => <Select {...props} {...control} />}
    </Field>
  );
}
