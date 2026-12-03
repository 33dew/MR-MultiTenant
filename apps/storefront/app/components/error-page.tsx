import type { ReactNode } from "react";

export interface ErrorPageProps {
  status: number;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  stack?: string;
}

export function ErrorPage({ status, title, children, action, stack }: ErrorPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-content flex-1 flex-col items-start justify-center gap-4 px-4 py-24 sm:px-6">
      <p className="text-micro font-medium text-accent-text uppercase tabular-nums">
        Błąd {status}
      </p>
      <h1 className="max-w-2xl text-display-lg">{title}</h1>
      <p className="max-w-xl text-body-lg text-ink-secondary">{children}</p>
      {action !== undefined && <div className="mt-4">{action}</div>}
      {stack !== undefined && (
        <pre className="mt-8 w-full overflow-x-auto rounded-md bg-canvas-soft p-4 font-mono text-caption text-ink-secondary">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
