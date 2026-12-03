import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        <h1 className="text-display-lg">{title}</h1>
        {description !== undefined && (
          <p className="max-w-2xl text-body text-ink-mute">{description}</p>
        )}
      </div>
      {actions !== undefined && <div className="flex shrink-0 gap-3">{actions}</div>}
    </header>
  );
}
