import { cx } from "@multitenant/ui";
import type { ComponentProps, ReactNode } from "react";

export interface PanelProps extends Omit<ComponentProps<"section">, "title"> {
  title?: ReactNode;
  titleId?: string;
  actions?: ReactNode;
  flush?: boolean;
  strong?: boolean;
}

export const panelTitleClassName = "text-[0.8125rem] font-[650]";

export function Panel({
  title,
  titleId,
  actions,
  flush = false,
  strong = false,
  className,
  children,
  ...props
}: PanelProps) {
  const header =
    title === undefined ? null : (
      <div
        className={cx(
          "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1",
          flush && "px-4.5 pt-3.5 pb-2.5",
        )}
      >
        <h2 id={titleId} className={panelTitleClassName}>
          {title}
        </h2>
        {actions}
      </div>
    );

  return (
    <section
      aria-labelledby={title === undefined ? undefined : titleId}
      className={cx(
        "flex min-w-0 flex-col border bg-surface",
        strong ? "border-ink" : "border-line",
        flush ? "" : "gap-3.5 px-4.5 py-4",
        className,
      )}
      {...props}
    >
      {header}
      {children}
    </section>
  );
}
