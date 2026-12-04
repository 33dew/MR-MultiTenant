import {
  BagIcon,
  buttonClassName,
  CloseIcon,
  cx,
  MenuIcon,
  StoreLogo,
  type StorePreset,
  UserIcon,
} from "@multitenant/ui";
import { useRef } from "react";
import { Link, useLocation } from "react-router";

import { ACCOUNT_PATH, loginLinkFor } from "~/account/paths";
import { CART_PATH } from "~/cart/cart";
import type { Category } from "~/catalogue/categories";
import type { Storefront } from "~/store/storefront";

import { CategoryBar, CategoryList, NEWEST_PATH, useDismissibleDetails } from "./category-nav";
import { HeaderSearch } from "./search-form";

export interface StoreHeaderProps {
  store: Storefront;
  preset: StorePreset;
  categories: readonly Category[];
  signedIn: boolean;
  cartCount: number;
  mobileSearch: boolean;
}

const headerTones: Record<StorePreset, string> = {
  druk: "border-b border-line bg-surface",
  auto: "border-b border-line bg-bg",
  zabawki: "border-b-2 border-ink bg-surface",
};

function CartLink({
  count,
  preset,
  compact,
}: {
  count: number;
  preset: StorePreset;
  compact: boolean;
}) {
  const labelled = preset === "druk" && !compact;

  return (
    <Link
      to={CART_PATH}
      className={cx(
        buttonClassName({
          variant: preset === "zabawki" && !compact ? "secondary" : "ghost",
          icon: compact,
        }),
        "relative font-medium",
        preset === "zabawki" && "font-bold",
      )}
    >
      <BagIcon />
      <span className={labelled ? undefined : "sr-only"}>Koszyk</span>
      <span
        className={cx(
          "inline-flex items-center justify-center font-bold tabular-nums",
          preset === "zabawki" && !compact
            ? "text-[0.9375rem]"
            : "h-5.5 min-w-5.5 rounded-full bg-accent px-1.5 text-xs text-on-accent preset-auto:rounded-none",
          compact && "absolute top-1.5 right-1 h-4.5 min-w-4.5 px-1 text-[0.6875rem]",
          count === 0 && preset !== "zabawki" && "sr-only",
        )}
      >
        {count}
      </span>
      <span className="sr-only">szt.</span>
    </Link>
  );
}

function MobileMenu({
  store,
  categories,
  accountHref,
  accountLabel,
}: {
  store: Storefront;
  categories: readonly Category[];
  accountHref: string;
  accountLabel: string;
}) {
  const root = useRef<HTMLDetailsElement>(null);

  useDismissibleDetails(root);

  return (
    <details ref={root} className="group">
      <summary
        aria-label="Menu kategorii"
        className={cx(
          buttonClassName({ variant: "ghost", icon: true }),
          "list-none [&::-webkit-details-marker]:hidden",
        )}
      >
        <MenuIcon size={20} className="group-open:hidden" />
        <CloseIcon size={20} className="hidden group-open:block" />
      </summary>
      <div className="fixed inset-x-0 top-14 bottom-0 z-30 overflow-y-auto border-t border-line bg-bg text-ink">
        <div className="flex flex-col gap-6 px-4 py-5">
          <HeaderSearch />
          {categories.length > 0 && (
            <nav aria-label="Kategorie w menu">
              <CategoryList categories={categories} />
            </nav>
          )}
          <nav aria-label="Na skróty" className="flex flex-col gap-1">
            <Link to={NEWEST_PATH} className="py-2 font-medium text-ink no-underline">
              Nowości
            </Link>
            <Link to={accountHref} className="py-2 font-medium text-ink no-underline">
              {accountLabel}
            </Link>
            <Link to="/" className="py-2 font-medium text-ink no-underline">
              {store.name} — strona główna
            </Link>
          </nav>
        </div>
      </div>
    </details>
  );
}

export function StoreHeader({
  store,
  preset,
  categories,
  signedIn,
  cartCount,
  mobileSearch,
}: StoreHeaderProps) {
  const location = useLocation();
  const accountHref = signedIn ? ACCOUNT_PATH : loginLinkFor(location.pathname, location.search);
  const accountLabel = signedIn ? "Konto" : "Zaloguj się";
  const logo = (
    <Link to="/" aria-label={`${store.name} — strona główna`} className="flex no-underline">
      <StoreLogo name={store.name} preset={preset} logoUrl={store.logoUrl} />
    </Link>
  );

  return (
    <header
      data-theme={preset === "auto" ? "dark" : undefined}
      className={cx("relative z-10 text-ink", headerTones[preset])}
    >
      <div className="flex h-14 items-center gap-0.5 bg-surface px-1.5 md:hidden">
        <MobileMenu
          key={location.key}
          store={store}
          categories={categories}
          accountHref={accountHref}
          accountLabel={accountLabel}
        />
        <Link
          to="/"
          aria-label={`${store.name} — strona główna`}
          className="mr-auto flex no-underline"
        >
          <StoreLogo name={store.name} preset={preset} logoUrl={store.logoUrl} size="sm" />
        </Link>
        <Link
          to={accountHref}
          aria-label={accountLabel}
          className={buttonClassName({ variant: "ghost", icon: true })}
        >
          <UserIcon />
        </Link>
        <CartLink count={cartCount} preset={preset} compact />
      </div>
      {mobileSearch && (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          <HeaderSearch />
        </div>
      )}

      <div className="hidden md:block">
        {preset === "druk" && (
          <div data-theme="dark" className="bg-bg text-ink">
            <p className="shell mono py-2 text-xs">
              Produkty „na zamówienie” drukujemy po opłaceniu — czas podajemy przy produkcie.
            </p>
          </div>
        )}
        <div className="shell">
          <div
            className={cx(
              "flex min-h-19 flex-wrap items-center gap-x-10 gap-y-3 py-3",
              preset === "auto" && "min-h-18 py-2.5",
              preset === "zabawki" && "min-h-20",
            )}
          >
            {logo}
            <HeaderSearch
              shortcut={preset === "druk"}
              className={
                preset === "druk" ? "max-w-155 flex-[1_1_320px]" : "max-w-130 flex-[1_1_300px]"
              }
            />
            <nav aria-label="Konto i koszyk" className="ml-auto flex gap-1">
              <Link
                to={accountHref}
                className={cx(
                  buttonClassName({ variant: "ghost" }),
                  "font-medium",
                  preset === "zabawki" && "font-semibold",
                )}
              >
                <UserIcon />
                {accountLabel}
              </Link>
              <CartLink count={cartCount} preset={preset} compact={false} />
            </nav>
          </div>
        </div>
        {categories.length > 0 && (
          <nav aria-label="Kategorie">
            <CategoryBar preset={preset} categories={categories} />
          </nav>
        )}
      </div>
    </header>
  );
}

export function FocusedHeader({ store, preset }: { store: Storefront; preset: StorePreset }) {
  return (
    <header className="border-b border-line bg-surface text-ink">
      <div className="shell flex min-h-14 max-w-310 flex-wrap items-center justify-between gap-6 md:min-h-18">
        <Link to="/" aria-label={`${store.name} — strona główna`} className="flex no-underline">
          <StoreLogo name={store.name} preset={preset} logoUrl={store.logoUrl} size="sm" />
        </Link>
        <Link to={CART_PATH} className="link text-sm text-ink">
          ‹ Wróć do koszyka
        </Link>
      </div>
    </header>
  );
}
