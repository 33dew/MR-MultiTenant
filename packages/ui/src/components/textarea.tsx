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
      className={controlClassName(invalid, cx("px-3 py-2 leading-normal", className))}
    />
  );
}

export interface TextareaFieldProps extends Omit<TextareaProps, "invalid"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export function TextareaField({
  label,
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
