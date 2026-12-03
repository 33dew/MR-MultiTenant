import { type ComponentProps, useId } from "react";

import { cx } from "../cx";

export interface InputProps extends ComponentProps<"input"> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid || props["aria-invalid"]}
      className={cx(
        "h-10 w-full rounded-sm border bg-surface px-3 text-body text-ink placeholder:text-ink-mute transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-canvas-soft disabled:text-ink-mute",
        invalid
          ? "border-danger focus-visible:outline-danger"
          : "border-hairline-strong focus:border-accent focus-visible:outline-accent",
        className,
      )}
    />
  );
}

export interface TextFieldProps extends Omit<InputProps, "invalid"> {
  label: string;
  hint?: string;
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
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const describedByIds = cx(describedBy, message !== undefined && messageId);

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-body-sm font-medium text-ink">
        {label}
      </label>
      <Input
        {...props}
        id={inputId}
        invalid={error !== undefined}
        aria-describedby={describedByIds === "" ? undefined : describedByIds}
      />
      {message !== undefined && (
        <p id={messageId} className={cx("text-caption", error ? "text-danger" : "text-ink-mute")}>
          {message}
        </p>
      )}
    </div>
  );
}
