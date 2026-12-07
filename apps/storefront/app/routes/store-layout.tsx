import { Alert, buttonClassName, LoadingBar } from "@multitenant/ui";
import {
  isRouteErrorResponse,
  Link,
  Outlet,
  useMatches,
  useNavigation,
  useRouteLoaderData,
} from "react-router";

import { skipRevalidationOnListingChanges } from "~/catalogue/revalidation";
import { useCategories } from "~/catalogue/use-categories";
import { ErrorPage, ReloadLink } from "~/components/error-page";
import { StoreFooter } from "~/components/store-footer";
import { FocusedHeader, StoreHeader } from "~/components/store-header";
import { fetchLegalLinks } from "~/legal/legal.server";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";
import { useStorefront, useStorePreset } from "~/store/use-storefront";

import type { Route } from "./+types/store-layout";

export async function loader({ context, request }: Route.LoaderArgs) {
  const { api, signedIn, categories, cart, takeFlash } = storefrontOf(context);
  const [tree, current, legal] = await Promise.all([
    categories(),
    orSignedOut(cart.current()),
    fetchLegalLinks(api, request.signal),
  ]);

  return {
    categories: tree,
    signedIn,
    cartCount: current?.items_count ?? 0,
    legal,
    flash: takeFlash(),
  };
}

export const shouldRevalidate = skipRevalidationOnListingChanges;

export function meta({ matches, error }: Route.MetaArgs): Route.MetaDescriptors {
  const name = matches[0].loaderData?.store.name;

  if (error === undefined || error === null || name === undefined) {
    return name === undefined ? [] : [{ title: name }];
  }

  const page =
    isRouteErrorResponse(error) && error.status === 404 ? "Nie znaleziono strony" : "Błąd";

  return [{ title: `${page} · ${name}` }, { name: "robots", content: "noindex" }];
}

const MOBILE_SEARCH_ROUTES = new Set(["routes/home"]);

function isFocused(handle: unknown): boolean {
  return typeof handle === "object" && handle !== null && Reflect.get(handle, "focused") === true;
}

function StoreShell({ children }: { children: React.ReactNode }) {
  const store = useStorefront();
  const preset = useStorePreset();
  const categories = useCategories();
  const data = useRouteLoaderData<typeof loader>("routes/store-layout");
  const flash = data?.flash ?? null;
  const signedIn = data?.signedIn ?? false;
  const navigation = useNavigation();
  const matches = useMatches();
  const mobileSearch = matches.some(({ id }) => MOBILE_SEARCH_ROUTES.has(id));
  const focused = matches.some(({ handle }) => isFocused(handle));

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#tresc"
        className="sr-only z-50 bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Przejdź do treści
      </a>
      <LoadingBar active={navigation.state === "loading"} />
      {focused ? (
        <FocusedHeader store={store} preset={preset} />
      ) : (
        <StoreHeader
          store={store}
          preset={preset}
          categories={categories}
          signedIn={signedIn}
          cartCount={data?.cartCount ?? 0}
          mobileSearch={mobileSearch}
        />
      )}
      {flash !== null && (
        <div className="shell pt-6">
          <Alert tone={flash.tone}>{flash.message}</Alert>
        </div>
      )}
      <div id="tresc" className="flex flex-1 flex-col">
        {children}
      </div>
      {!focused && (
        <StoreFooter
          store={store}
          preset={preset}
          categories={categories}
          signedIn={signedIn}
          legal={data?.legal ?? []}
        />
      )}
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
    <Link to="/" className={buttonClassName({ variant: notFound ? "primary" : "secondary" })}>
      Strona główna
    </Link>
  );

  return (
    <StoreShell>
      {notFound ? (
        <ErrorPage status={404} title="Nie znaleźliśmy tej strony" actions={home}>
          Strona mogła zostać przeniesiona albo adres zawiera literówkę. Sprawdź adres albo zacznij
          od strony głównej.
        </ErrorPage>
      ) : (
        <ErrorPage
          status={isRouteErrorResponse(error) ? error.status : 500}
          title="Coś poszło nie tak po naszej stronie."
          actions={
            <>
              <ReloadLink />
              {home}
            </>
          }
          stack={import.meta.env.DEV && error instanceof Error ? error.stack : undefined}
        >
          Twój koszyk i zamówienia są bezpieczne. Spróbuj odświeżyć stronę za chwilę.
        </ErrorPage>
      )}
    </StoreShell>
  );
}
