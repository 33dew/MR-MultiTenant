import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { APP_NAME } from "./navigation";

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

export function meta(): Route.MetaDescriptors {
  return [{ title: APP_NAME }];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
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

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <main className="mx-auto flex max-w-content flex-col gap-4 px-4 py-24 sm:px-6">
      <p className="text-micro font-medium text-accent-text uppercase tabular-nums">
        Błąd {status}
      </p>
      <h1 className="text-display-lg">Coś poszło nie tak</h1>
      <p className="max-w-xl text-body-lg text-ink-secondary">
        Nie udało się wczytać panelu. Spróbuj ponownie za chwilę.
      </p>
      {stack !== undefined && (
        <pre className="w-full overflow-x-auto rounded-md bg-canvas-soft p-4 font-mono text-caption text-ink-secondary">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
