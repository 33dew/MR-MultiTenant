import { Alert, cx } from "@multitenant/ui";
import {
  isRouteErrorResponse,
  Link,
  Outlet,
  type UIMatch,
  useMatches,
  useRouteLoaderData,
} from "react-router";

import { skipRevalidationOnListingChanges } from "~/catalogue/revalidation";
import { useCategories } from "~/catalogue/use-categories";
import { ErrorPage } from "~/components/error-page";
import { StoreFooter } from "~/components/store-footer";
import { StoreHeader } from "~/components/store-header";
import { orSignedOut, storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/store-layout";

export async function loader({ context }: Route.LoaderArgs) {
  const { signedIn, categories, cart, takeFlash } = storefrontOf(context);
  const [tree, current] = await Promise.all([categories(), orSignedOut(cart.current())]);

  return {
    categories: tree,
    signedIn,
    cartCount: current?.items_count ?? 0,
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

function showsPhotoCredits(matches: readonly UIMatch[]): boolean {
  return matches.some(
    ({ handle }) =>
      typeof handle === "object" && handle !== null && Reflect.get(handle, "photoCredits") === true,
  );
}

function StoreShell({ children }: { children: React.ReactNode }) {
  const store = useStorefront();
  const categories = useCategories();
  const data = useRouteLoaderData<typeof loader>("routes/store-layout");
  const flash = data?.flash ?? null;
  const matches = useMatches();
  const photoCredits = store.isPrimary && showsPhotoCredits(matches);

  return (
    <div
      className={cx(
        "flex min-h-dvh flex-col [--store-header-h:4.0625rem]",
        categories.length > 0 && "md:[--store-header-h:6.625rem]",
      )}
    >
      <StoreHeader
        store={store}
        categories={categories}
        signedIn={data?.signedIn ?? false}
        cartCount={data?.cartCount ?? 0}
      />
      {flash !== null && (
        <div className="mx-auto w-full max-w-content px-4 pt-6 sm:px-6">
          <Alert tone={flash.tone}>{flash.message}</Alert>
        </div>
      )}
      <div className="flex flex-1 flex-col">{children}</div>
      <StoreFooter store={store} photoCredits={photoCredits} />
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
