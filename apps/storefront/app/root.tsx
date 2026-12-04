import { LinkProvider, storeThemeAttributes } from "@multitenant/ui";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import { skipRevalidationOnListingChanges } from "./catalogue/revalidation";
import "./app.css";
import { ErrorPage, ReloadLink } from "./components/error-page";
import { RouterLink } from "./components/router-link";
import { resolveStorefront, storefrontOf } from "./store/storefront.server";

const DEFAULT_LOCALE = "pl";

export const middleware: Route.MiddlewareFunction[] = [resolveStorefront];

export function loader({ context }: Route.LoaderArgs) {
  return { store: storefrontOf(context).store };
}

export const shouldRevalidate = skipRevalidationOnListingChanges;

export function meta({ loaderData, error }: Route.MetaArgs): Route.MetaDescriptors {
  if (loaderData !== undefined) {
    return [{ title: loaderData.store.name }];
  }

  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return [
    { title: notFound ? "Nie znaleziono sklepu" : "Sklep chwilowo niedostępny" },
    { name: "robots", content: "noindex" },
  ];
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");

  return (
    <html
      lang={data?.store.locale ?? DEFAULT_LOCALE}
      {...storeThemeAttributes(data?.store.theme)}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="bg-bg text-ink antialiased">
        <LinkProvider component={RouterLink}>{children}</LinkProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

function hostOf(error: unknown): string | null {
  if (!isRouteErrorResponse(error) || typeof error.data !== "object" || error.data === null) {
    return null;
  }

  const host: unknown = Reflect.get(error.data, "host");

  return typeof host === "string" ? host : null;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) {
    const host = hostOf(error);

    return (
      <ErrorPage status={404} title="Nie znaleźliśmy tego sklepu">
        {host === null ? (
          "Pod tym adresem nie działa żaden z naszych sklepów."
        ) : (
          <>
            Pod adresem <span className="mono text-ink">{host}</span> nie działa żaden z naszych
            sklepów. Sprawdź, czy adres jest poprawny.
          </>
        )}
      </ErrorPage>
    );
  }

  if (isRouteErrorResponse(error) && error.status === 503) {
    return (
      <ErrorPage status={503} title="Sklep jest chwilowo niedostępny" actions={<ReloadLink />}>
        Pracujemy nad tym. Spróbuj ponownie za kilka minut.
      </ErrorPage>
    );
  }

  return (
    <ErrorPage
      status={isRouteErrorResponse(error) ? error.status : 500}
      title="Coś poszło nie tak po naszej stronie."
      actions={<ReloadLink />}
      stack={import.meta.env.DEV && error instanceof Error ? error.stack : undefined}
    >
      Spróbuj odświeżyć stronę za chwilę. Twój koszyk i zamówienia są bezpieczne.
    </ErrorPage>
  );
}
