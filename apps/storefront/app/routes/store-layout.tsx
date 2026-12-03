import { isRouteErrorResponse, Link, Outlet } from "react-router";

import { ErrorPage } from "~/components/error-page";
import { StoreFooter } from "~/components/store-footer";
import { StoreHeader } from "~/components/store-header";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/store-layout";

export function meta({ matches, error }: Route.MetaArgs): Route.MetaDescriptors {
  const name = matches[0].loaderData?.store.name;

  if (error === undefined || error === null || name === undefined) {
    return name === undefined ? [] : [{ title: name }];
  }

  const page =
    isRouteErrorResponse(error) && error.status === 404 ? "Nie znaleziono strony" : "Błąd";

  return [{ title: `${page} · ${name}` }, { name: "robots", content: "noindex" }];
}

function StoreShell({ children }: { children: React.ReactNode }) {
  const store = useStorefront();

  return (
    <div className="flex min-h-dvh flex-col">
      <StoreHeader store={store} />
      <div className="flex flex-1 flex-col">{children}</div>
      <StoreFooter store={store} />
    </div>
  );
}

export default function StoreLayout() {
  return (
    <StoreShell>
      <Outlet />
    </StoreShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const home = (
    <Link to="/" className="text-body text-accent-text underline-offset-4 hover:underline">
      Wróć na stronę główną
    </Link>
  );

  return (
    <StoreShell>
      {notFound ? (
        <ErrorPage status={404} title="Nie znaleźliśmy tej strony" action={home}>
          Strona mogła zostać przeniesiona albo adres zawiera literówkę.
        </ErrorPage>
      ) : (
        <ErrorPage
          status={isRouteErrorResponse(error) ? error.status : 500}
          title="Coś poszło nie tak"
          action={home}
          stack={import.meta.env.DEV && error instanceof Error ? error.stack : undefined}
        >
          Nie udało się wczytać strony. Spróbuj ponownie za chwilę.
        </ErrorPage>
      )}
    </StoreShell>
  );
}
