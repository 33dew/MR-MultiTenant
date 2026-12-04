import { buttonClassName } from "@multitenant/ui";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

export interface ErrorPageProps {
  status: number;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  stack?: string;
}

export function ErrorPage({ status, title, children, actions, stack }: ErrorPageProps) {
  return (
    <main className="shell flex flex-1 flex-col items-start gap-5 py-16 sm:py-24">
      <p className="mono font-semibold text-err">BŁĄD {status}</p>
      <h1 className="heading max-w-4xl text-h1 sm:text-d2">{title}</h1>
      <p className="max-w-xl text-ink-2">{children}</p>
      {actions !== undefined && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      {stack !== undefined && (
        <pre className="mt-6 w-full overflow-x-auto rounded-xs border border-line bg-surface p-4 font-mono text-xs text-ink-2">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}

export function ReloadLink() {
  const location = useLocation();

  return (
    <a
      href={`${location.pathname}${location.search}`}
      className={buttonClassName({ variant: "ink" })}
    >
      Odśwież stronę
    </a>
  );
}
