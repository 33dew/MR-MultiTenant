import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { controlClassName, Field } from "./field";

export interface TextareaProps extends ComponentProps<"textarea"> {
  invalid?: boolean;
}

export function Textarea({ invalid = false, className, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      {...props}
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClassName(
        invalid,
        cx("min-h-26 px-(--control-px) py-2.5 leading-normal", className),
      )}
    />
  );
}

export interface TextareaFieldProps extends Omit<TextareaProps, "invalid"> {
  label: ReactNode;
  optional?: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export function TextareaField({
  label,
  optional,
  hint,
  error,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: TextareaFieldProps) {
  return (
    <Field
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      id={id}
      className={className}
      aria-describedby={describedBy}
    >
      {(control) => <Textarea {...props} {...control} />}
    </Field>
  );
}
