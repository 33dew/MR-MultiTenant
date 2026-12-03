import { type ReactNode, useId } from "react";

import { cx } from "../cx";

export interface FieldControlProps {
  id: string;
  invalid: boolean;
  "aria-describedby": string | undefined;
}

export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  id?: string;
  className?: string;
  "aria-describedby"?: string;
  children: (control: FieldControlProps) => ReactNode;
}

export function Field({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": describedBy,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const messageId = `${controlId}-message`;
  const message = error ?? hint;
  const describedByIds = cx(describedBy, message !== undefined && messageId);

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={controlId} className="text-body-sm font-medium text-ink">
        {label}
      </label>
      {children({
        id: controlId,
        invalid: error !== undefined,
        "aria-describedby": describedByIds === "" ? undefined : describedByIds,
      })}
      {message !== undefined && (
        <p
          id={messageId}
          className={cx("text-caption", error === undefined ? "text-ink-mute" : "text-danger")}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export function controlClassName(invalid: boolean, className?: string): string {
  return cx(
    "w-full rounded-sm border bg-surface text-body text-ink placeholder:text-ink-mute transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-canvas-soft disabled:text-ink-mute",
    invalid
      ? "border-danger focus-visible:outline-danger"
      : "border-hairline-strong focus:border-accent focus-visible:outline-accent",
    className,
  );
}
