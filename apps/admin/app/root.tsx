import { LinkProvider } from "@multitenant/ui";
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
import "./app.css";
import { ErrorStack } from "./components/error-stack";
import { pageTitleClassName } from "./components/page-header";
import { RouterLink } from "./components/router-link";
import { colorSchemeAttribute } from "./lib/color-scheme";
import { colorSchemeFrom } from "./lib/session.server";
import { APP_NAME } from "./navigation";

export async function loader({ request }: Route.LoaderArgs) {
  return { colorScheme: await colorSchemeFrom(request) };
}

export function meta(): Route.MetaDescriptors {
  return [{ title: APP_NAME }];
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");

  return (
    <html lang="pl" data-theme={colorSchemeAttribute(data?.colorScheme ?? "system")}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <Meta />
        <Links />
      </head>
      <body data-ui="admin" className="bg-bg text-ink">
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

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <main className="mx-auto flex max-w-page flex-col items-start gap-3 px-6 py-24">
      <p className="eyebrow text-ink-3">Błąd {status}</p>
      <h1 className={pageTitleClassName}>Coś poszło nie tak</h1>
      <p className="max-w-prose text-ink-2">
        Nie udało się wczytać panelu. Spróbuj ponownie za chwilę.
      </p>
      {stack !== undefined && <ErrorStack stack={stack} />}
    </main>
  );
}
