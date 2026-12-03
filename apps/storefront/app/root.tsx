import { storeThemeStyle } from "@multitenant/ui";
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
import { ErrorPage } from "./components/error-page";
import { resolveStorefront, storefrontOf } from "./store/storefront.server";

const DEFAULT_LOCALE = "pl";

const ENTRANCE_SCRIPT =
  "document.documentElement.classList.add('m-enter','mo-js');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)";

export const middleware: Route.MiddlewareFunction[] = [resolveStorefront];

export function loader({ context }: Route.LoaderArgs) {
  return { store: storefrontOf(context).store };
}

export const shouldRevalidate = skipRevalidationOnListingChanges;

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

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
      style={storeThemeStyle(data?.store.theme)}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {data?.store.isPrimary === true && (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static inline script that marks the hero entrance before the first paint
          <script dangerouslySetInnerHTML={{ __html: ENTRANCE_SCRIPT }} />
        )}
        <Meta />
        <Links />
      </head>
      <body className="bg-canvas text-ink">
        {children}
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
            Pod adresem <span className="font-medium text-ink">{host}</span> nie działa żaden z
            naszych sklepów. Sprawdź, czy adres jest poprawny.
          </>
        )}
      </ErrorPage>
    );
  }

  if (isRouteErrorResponse(error) && error.status === 503) {
    return (
      <ErrorPage status={503} title="Sklep jest chwilowo niedostępny">
        Pracujemy nad tym. Spróbuj ponownie za kilka minut.
      </ErrorPage>
    );
  }

  return (
    <ErrorPage
      status={isRouteErrorResponse(error) ? error.status : 500}
      title="Coś poszło nie tak"
      stack={import.meta.env.DEV && error instanceof Error ? error.stack : undefined}
    >
      Nie udało się wczytać strony. Spróbuj ponownie za chwilę.
    </ErrorPage>
  );
}
