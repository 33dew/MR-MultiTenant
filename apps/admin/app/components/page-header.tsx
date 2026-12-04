import type { ReactNode } from "react";

export const pageTitleClassName = "text-[1.375rem] leading-[1.15] font-[780] tracking-[-0.01em]";

export interface PageHeaderProps {
  title: ReactNode;
  count?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, count, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <h1 className={pageTitleClassName}>{title}</h1>
          {count !== undefined && <span className="text-ink-3 tabular-nums">{count}</span>}
        </div>
        {description !== undefined && <p className="text-xs text-ink-2">{description}</p>}
      </div>
      {actions !== undefined && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
