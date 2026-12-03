import { cx, StoreLogo } from "@multitenant/ui";
import { Link, useLocation } from "react-router";

import { ACCOUNT_PATH, loginLinkFor } from "~/account/paths";
import { CART_PATH } from "~/cart/cart";
import type { Category } from "~/catalogue/categories";
import type { Storefront } from "~/store/storefront";

import { CategoryNav, CategoryTree } from "./category-nav";
import { SearchForm } from "./search-form";

export interface StoreHeaderProps {
  store: Storefront;
  categories: readonly Category[];
  signedIn: boolean;
  cartCount: number;
}

export function StoreHeader({ store, categories, signedIn, cartCount }: StoreHeaderProps) {
  const location = useLocation();
  const accountHref = signedIn ? ACCOUNT_PATH : loginLinkFor(location.pathname, location.search);
  const accountLabel = signedIn ? "Moje konto" : "Zaloguj się";

  return (
    <header className="relative border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-16 max-w-content items-center gap-2 px-4 sm:gap-6 sm:px-6">
        <Link
          to="/"
          className="shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <StoreLogo name={store.name} logoUrl={store.logoUrl} />
        </Link>
        <SearchForm className="ml-auto hidden w-full max-w-sm md:flex" />
        <Link
          to={accountHref}
          className="ml-auto hidden h-9 shrink-0 items-center rounded-full px-3 text-body-sm font-medium text-ink hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex md:ml-0"
        >
          {accountLabel}
        </Link>
        <Link
          to={CART_PATH}
          className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-full sm:ml-0 px-3 text-body-sm font-medium text-ink hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Koszyk
          <span
            className={cx(
              "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-caption tabular-nums",
              cartCount > 0 ? "bg-accent text-accent-foreground" : "bg-canvas-soft text-ink-mute",
            )}
          >
            {cartCount}
            <span className="sr-only"> {cartCount === 1 ? "sztuka" : "szt."}</span>
          </span>
        </Link>
        <details key={location.key} className="group md:hidden">
          <summary className="inline-flex h-9 cursor-pointer list-none items-center rounded-full border border-hairline px-4 text-body-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Zamknij</span>
          </summary>
          <div className="absolute inset-x-0 top-16 z-30 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-hairline bg-canvas px-4 pt-4 pb-6 shadow-floating">
            <SearchForm />
            <Link
              to={accountHref}
              className="mt-4 flex min-h-10 items-center rounded-sm px-2 text-body font-medium text-ink hover:bg-canvas-soft focus-visible:outline-2 focus-visible:outline-accent sm:hidden"
            >
              {accountLabel}
            </Link>
            {categories.length > 0 && (
              <nav aria-label="Kategorie" className="mt-6">
                <p className="mb-2 px-2 text-micro font-medium text-ink-mute uppercase">
                  Kategorie
                </p>
                <CategoryTree categories={categories} />
              </nav>
            )}
          </div>
        </details>
      </div>
      {categories.length > 0 && (
        <nav aria-label="Kategorie" className="hidden border-t border-hairline md:block">
          <div className="mx-auto max-w-content px-3 sm:px-3.5">
            <CategoryNav categories={categories} />
          </div>
        </nav>
      )}
    </header>
  );
}
