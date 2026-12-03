import { Alert } from "@multitenant/ui";
import { isRouteErrorResponse, Outlet, useRouteLoaderData } from "react-router";

import { PageHeader } from "~/components/page-header";
import { Sidebar } from "~/components/sidebar";
import { Topbar } from "~/components/topbar";
import { adminMiddleware, adminOf } from "~/lib/admin.server";
import { pageTitle } from "~/navigation";

import type { Route } from "./+types/admin-layout";

export const middleware: Route.MiddlewareFunction[] = [adminMiddleware];

export function loader({ context }: Route.LoaderArgs) {
  const { session, stores, store, user } = adminOf(context);

  return {
    user: { name: user.name, email: user.email },
    stores: stores.map(({ id, name, is_active }) => ({ id, name, is_active })),
    storeId: store?.id ?? null,
    flash: session.get("flash") ?? null,
  };
}

export function meta({ error }: Route.MetaArgs): Route.MetaDescriptors {
  if (error === undefined || error === null) {
    return [];
  }

  return [{ title: pageTitle(errorCopy(error).title) }];
}

function Shell({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("routes/admin-layout");

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[15rem_1fr]">
      <Sidebar />
      <div className="flex min-w-0 flex-col">
        <Topbar
          stores={data?.stores ?? []}
          storeId={data?.storeId ?? null}
          user={data?.user ?? null}
        />
        <main className="mx-auto flex w-full max-w-content flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:py-12">
          {data?.flash != null && <Alert tone={data.flash.tone}>{data.flash.message}</Alert>}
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

function errorCopy(error: unknown): { title: string; description: string } {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return {
      title: "Nie znaleziono strony",
      description: "Ta strona albo rekord nie istnieje. Wybierz sekcję z menu.",
    };
  }

  if (isRouteErrorResponse(error) && (error.status === 401 || error.status === 403)) {
    return {
      title: "Brak dostępu",
      description:
        "Nie masz uprawnień do tej strony. Zaloguj się ponownie albo wybierz inną sekcję.",
    };
  }

  return {
    title: "Coś poszło nie tak",
    description: "Nie udało się wczytać strony. Spróbuj ponownie za chwilę.",
  };
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { title, description } = errorCopy(error);
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <Shell>
      <PageHeader title={title} description={description} />
      {stack !== undefined && (
        <pre className="w-full overflow-x-auto rounded-md bg-canvas-soft p-4 font-mono text-caption text-ink-secondary">
          <code>{stack}</code>
        </pre>
      )}
    </Shell>
  );
}
