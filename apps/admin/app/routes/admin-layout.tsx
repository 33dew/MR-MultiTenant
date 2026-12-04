import { Alert, LoadingBar } from "@multitenant/ui";
import { isRouteErrorResponse, Outlet, useNavigation, useRouteLoaderData } from "react-router";

import { ErrorStack } from "~/components/error-stack";
import { PageHeader } from "~/components/page-header";
import { Sidebar } from "~/components/sidebar";
import { Topbar } from "~/components/topbar";
import { adminMiddleware, adminOf } from "~/lib/admin.server";
import { pageTitle } from "~/navigation";
import { noOrderFilters } from "~/orders/order-filters";
import { countOrders } from "~/orders/orders.server";

import type { Route } from "./+types/admin-layout";

export const middleware: Route.MiddlewareFunction[] = [adminMiddleware];

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, session, stores, store, user } = adminOf(context);
  const paidOrders = await countOrders(
    api,
    { ...noOrderFilters, status: "paid" },
    request.signal,
  ).catch(() => null);

  return {
    user: { name: user.name, email: user.email },
    stores: stores.map(({ id, name, is_active, is_primary, theme }) => ({
      id,
      name,
      is_active,
      is_primary,
      theme,
    })),
    storeId: store?.id ?? null,
    flash: session.get("flash") ?? null,
    counters: paidOrders === null ? {} : { paidOrders },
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
  const navigation = useNavigation();

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <LoadingBar active={navigation.state !== "idle"} />
      <div className="bg-sunk lg:border-r lg:border-line">
        <Sidebar
          stores={data?.stores ?? []}
          storeId={data?.storeId ?? null}
          counters={data?.counters ?? {}}
        />
      </div>
      <div className="flex min-w-0 flex-col">
        <Topbar
          stores={data?.stores ?? []}
          storeId={data?.storeId ?? null}
          user={data?.user ?? null}
        />
        <main className="flex w-full flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6">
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
      {stack !== undefined && <ErrorStack stack={stack} />}
    </Shell>
  );
}
