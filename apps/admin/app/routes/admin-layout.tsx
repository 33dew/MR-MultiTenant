import { isRouteErrorResponse, Outlet } from "react-router";

import { PageHeader } from "~/components/page-header";
import { Sidebar } from "~/components/sidebar";
import { Topbar } from "~/components/topbar";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/admin-layout";

export function meta({ error }: Route.MetaArgs): Route.MetaDescriptors {
  if (error === undefined || error === null) {
    return [];
  }

  return [
    {
      title: pageTitle(
        isRouteErrorResponse(error) && error.status === 404 ? "Nie znaleziono strony" : "Błąd",
      ),
    },
  ];
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[15rem_1fr]">
      <Sidebar />
      <div className="flex min-w-0 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <Shell>
      <div className="flex flex-col gap-6">
        <PageHeader
          title={notFound ? "Nie znaleziono strony" : "Coś poszło nie tak"}
          description={
            notFound
              ? "Ta strona nie istnieje w panelu. Wybierz sekcję z menu."
              : "Nie udało się wczytać strony. Spróbuj ponownie za chwilę."
          }
        />
        {stack !== undefined && (
          <pre className="w-full overflow-x-auto rounded-md bg-canvas-soft p-4 font-mono text-caption text-ink-secondary">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </Shell>
  );
}
