import { type ReactNode, useId } from "react";

import { cx } from "../cx";
import { ErrorIcon } from "./icons";

export interface FieldControlProps {
  id: string;
  invalid: boolean;
  "aria-describedby": string | undefined;
}

export interface FieldProps {
  label: ReactNode;
  optional?: ReactNode;
  hint?: ReactNode;
  error?: string;
  id?: string;
  className?: string;
  hideLabel?: boolean;
  aside?: ReactNode;
  "aria-describedby"?: string;
  children: (control: FieldControlProps) => ReactNode;
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span
      id={id}
      className="flex items-start gap-1.5 text-[0.8125rem] font-semibold text-err admin:text-xs"
    >
      <ErrorIcon size={16} className="mt-px shrink-0" />
      <span>{children}</span>
    </span>
  );
}

export function FieldHint({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} className="text-[0.8125rem] text-ink-2 admin:text-xs">
      {children}
    </span>
  );
}

export function labelClassName(className?: string): string {
  return cx("text-sm font-semibold text-ink admin:text-xs", className);
}

export function Field({
  label,
  optional,
  hint,
  error,
  id,
  className,
  hideLabel = false,
  aside,
  "aria-describedby": describedBy,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const messageId = `${controlId}-message`;
  const describedByIds = cx(describedBy, (error ?? hint) !== undefined && messageId);
  const labelElement = (
    <label htmlFor={controlId} className={labelClassName(hideLabel ? "sr-only" : undefined)}>
      {label}
      {optional !== undefined && (
        <>
          {" "}
          <span className="font-normal text-ink-3">{optional}</span>
        </>
      )}
    </label>
  );

  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      {aside === undefined ? (
        labelElement
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          {labelElement}
          {aside}
        </div>
      )}
      {children({
        id: controlId,
        invalid: error !== undefined,
        "aria-describedby": describedByIds === "" ? undefined : describedByIds,
      })}
      {error !== undefined ? (
        <FieldError id={messageId}>{error}</FieldError>
      ) : (
        hint !== undefined && <FieldHint id={messageId}>{hint}</FieldHint>
      )}
    </div>
  );
}

export function controlClassName(invalid: boolean, className?: string): string {
  return cx(
    "w-full rounded-xs border bg-surface text-(length:--control-text) text-ink transition-colors duration-150 placeholder:text-ink-3 disabled:cursor-not-allowed disabled:bg-sunk disabled:text-ink-2",
    invalid
      ? "border-err shadow-[inset_0_0_0_1px_var(--err)]"
      : "border-line-strong hover:border-ink-3",
    "preset-zabawki:border-2",
    invalid ? "" : "preset-zabawki:border-ink",
    className,
  );
}
