import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { controlClassName, Field, type FieldProps } from "./field";

export interface InputProps extends ComponentProps<"input"> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClassName(invalid, cx("h-(--control-h) px-(--control-px)", className))}
    />
  );
}

export interface TextFieldProps extends Omit<InputProps, "invalid"> {
  label: ReactNode;
  optional?: ReactNode;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  aside?: FieldProps["aside"];
  inputClassName?: string;
}

export function TextField({
  label,
  optional,
  hint,
  error,
  hideLabel,
  aside,
  id,
  className,
  inputClassName,
  "aria-describedby": describedBy,
  ...props
}: TextFieldProps) {
  return (
    <Field
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      aside={aside}
      id={id}
      className={className}
      aria-describedby={describedBy}
    >
      {(control) => <Input {...props} {...control} className={inputClassName} />}
    </Field>
  );
}
