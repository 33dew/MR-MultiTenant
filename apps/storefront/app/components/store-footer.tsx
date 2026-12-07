import { cx, StoreLogo, type StorePreset } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { ACCOUNT_PATH, LOGIN_PATH, REGISTER_PATH } from "~/account/paths";
import { CART_PATH } from "~/cart/cart";
import { type Category, categoryHref } from "~/catalogue/categories";
import { CATALOGUE_PATH } from "~/catalogue/listing";
import type { LegalLink } from "~/legal/legal";
import type { Storefront } from "~/store/storefront";
import { NewsletterSignup } from "./newsletter-signup";

const FOOTER_CATEGORIES = 6;

function FooterNav({
  label,
  heading,
  links,
}: {
  label: string;
  heading: ReactNode;
  links: ReadonlyArray<{ to: string; label: string }>;
}) {
  return (
    <nav aria-label={label} className="flex flex-[1_1_160px] flex-col gap-2.5">
      <p className="eyebrow mb-1 text-ink-3">{heading}</p>
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          className="self-start text-sm text-ink no-underline hover:underline hover:underline-offset-3"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function StoreFooter({
  store,
  preset,
  categories,
  signedIn,
  legal,
}: {
  store: Storefront;
  preset: StorePreset;
  categories: readonly Category[];
  signedIn: boolean;
  legal: readonly LegalLink[];
}) {
  const shopLinks = [
    ...categories
      .slice(0, FOOTER_CATEGORIES)
      .map((category) => ({ to: categoryHref(category), label: category.name })),
    { to: CATALOGUE_PATH, label: "Wszystkie produkty" },
  ];
  const accountLinks = signedIn
    ? [
        { to: `${ACCOUNT_PATH}/zamowienia`, label: "Zamówienia" },
        { to: `${ACCOUNT_PATH}/adresy`, label: "Adresy" },
        { to: CART_PATH, label: "Koszyk" },
      ]
    : [
        { to: LOGIN_PATH, label: "Zaloguj się" },
        { to: REGISTER_PATH, label: "Załóż konto" },
        { to: CART_PATH, label: "Koszyk" },
      ];
  const dark = preset === "druk";

  return (
    <footer
      data-theme={dark ? "dark" : undefined}
      className={cx(
        "mt-20 bg-bg text-ink md:mt-30",
        dark ? "border-t border-line" : "border-t border-ink",
      )}
    >
      <div className="shell flex flex-wrap gap-x-16 gap-y-10 pt-12 pb-8 md:pt-16">
        <div className="flex flex-[2_1_320px] flex-col gap-4">
          {dark ? (
            <StoreLogo name={store.name} preset={preset} logoUrl={null} size="lg" mark={false} />
          ) : (
            <p className="heading text-h3">{store.name}</p>
          )}
          <p className="max-w-90 text-sm text-ink-2">
            {store.isPrimary
              ? "Wydruki 3D z magazynu i na zamówienie. Jedno konto działa we wszystkich naszych sklepach."
              : "Część sieci sklepów z wydrukami 3D. Jedno konto działa we wszystkich naszych sklepach."}
          </p>
        </div>
        <FooterNav label="Sklep" heading="Sklep" links={shopLinks} />
        <FooterNav label="Konto w stopce" heading="Konto" links={accountLinks} />
        {legal.length > 0 && <FooterNav label="Informacje" heading="Informacje" links={legal} />}
        <NewsletterSignup />
      </div>
      <div className="shell mono flex flex-wrap justify-between gap-4 border-t border-line pt-5 pb-8 text-xs text-ink-3">
        <span>© {store.name}</span>
        <span>Ceny w {store.currency}</span>
      </div>
    </footer>
  );
}
