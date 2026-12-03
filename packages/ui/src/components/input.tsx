import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { controlClassName, Field } from "./field";

export interface InputProps extends ComponentProps<"input"> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClassName(invalid, cx("h-10 px-3", className))}
    />
  );
}

export interface TextFieldProps extends Omit<InputProps, "invalid"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export function TextField({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: TextFieldProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={className}
      aria-describedby={describedBy}
    >
      {(control) => <Input {...props} {...control} />}
    </Field>
  );
}
