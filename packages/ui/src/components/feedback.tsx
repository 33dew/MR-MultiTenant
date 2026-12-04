import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";

export interface EmptyStateProps extends Omit<ComponentProps<"div">, "title"> {
  eyebrow?: ReactNode;
  title: ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  actions?: ReactNode;
}

export function EmptyState({
  eyebrow,
  title,
  titleAs: Title = "h2",
  actions,
  className,
  children,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cx(
        "flex flex-col items-start gap-3 rounded-sm border border-dashed border-line-strong p-6 sm:p-10 preset-zabawki:border-2 preset-zabawki:border-ink",
        className,
      )}
      {...props}
    >
      {eyebrow !== undefined && <p className="mono text-xs text-ink-3">{eyebrow}</p>}
      <Title className="heading text-h3">{title}</Title>
      {children !== undefined && <div className="max-w-prose text-sm text-ink-2">{children}</div>}
      {actions !== undefined && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden="true" className={cx("rounded-xs bg-sunk", className)} {...props} />;
}

export function LoadingBar({
  active,
  label = "Ładowanie strony",
}: {
  active: boolean;
  label?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-hidden={!active}
      className={cx(
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-line opacity-0 transition-opacity duration-150",
        active && "opacity-100 delay-300",
      )}
    >
      <div
        className={cx("h-full origin-left bg-accent", active ? "animate-loading-bar" : "scale-x-0")}
      />
    </div>
  );
}

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cx(
        "rounded-[3px] border border-b-2 border-line-strong px-[5px] py-px font-mono text-[0.6875rem] text-ink-2",
        className,
      )}
      {...props}
    />
  );
}

export function Dot({ color, className }: { color?: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-block size-2 shrink-0 rounded-full bg-current", className)}
      style={color === undefined ? undefined : { backgroundColor: color }}
    />
  );
}
