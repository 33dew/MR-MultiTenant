import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { controlClassName, Field } from "./field";

export interface SelectProps extends ComponentProps<"select"> {
  invalid?: boolean;
}

export function Select({ invalid = false, className, ...props }: SelectProps) {
  return (
    <select
      {...props}
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClassName(invalid, cx("h-10 px-3 pr-8", className))}
    />
  );
}

export interface SelectFieldProps extends Omit<SelectProps, "invalid"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export function SelectField({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: SelectFieldProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={className}
      aria-describedby={describedBy}
    >
      {(control) => <Select {...props} {...control} />}
    </Field>
  );
}
