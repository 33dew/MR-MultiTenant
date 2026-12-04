import { Breadcrumbs, type Crumb, cx } from "@multitenant/ui";
import type { ReactNode } from "react";
import { useLocation, useNavigation } from "react-router";

import { type ListParams, productCountLabel } from "~/catalogue/listing";
import type { ProductSummary } from "~/catalogue/product";

import { ListingFooter, SortForm } from "./listing-controls";
import { ProductGrid } from "./product-card";

export interface ProductListingProps {
  crumbs: readonly Crumb[];
  title: ReactNode;
  intro?: ReactNode;
  chips?: ReactNode;
  aside?: ReactNode;
  products: readonly ProductSummary[];
  params: ListParams;
  total: number;
  lastPage: number;
  empty: ReactNode;
}

function useRelisting(): boolean {
  const navigation = useNavigation();
  const location = useLocation();

  return navigation.state === "loading" && navigation.location.pathname === location.pathname;
}

export function ProductListing({
  crumbs,
  title,
  intro,
  chips,
  aside,
  products,
  params,
  total,
  lastPage,
  empty,
}: ProductListingProps) {
  const relisting = useRelisting();

  return (
    <main className="shell flex flex-col pt-4 md:pt-10">
      <Breadcrumbs items={crumbs} />
      <header className="mt-4 flex flex-wrap items-end justify-between gap-6 md:mt-5 md:border-b md:border-ink md:pb-7">
        <div className="flex max-w-180 flex-col gap-3">
          <h1 className="heading text-[2.5rem] leading-none md:text-d2">{title}</h1>
          {intro !== undefined && <div className="text-ink-2">{intro}</div>}
        </div>
        {chips !== undefined && <div className="w-full md:hidden">{chips}</div>}
        <div className="flex w-full flex-wrap items-center gap-3 border-y border-line py-2.5 md:w-auto md:items-end md:border-0 md:py-0">
          <p
            className="flex-1 text-sm text-ink-2 tabular-nums md:mr-2 md:flex-none md:self-center"
            aria-live="polite"
          >
            {productCountLabel(total)}
          </p>
          {total > 0 && <SortForm current={params.sort} />}
        </div>
      </header>
      <div className="flex flex-wrap gap-x-12 gap-y-10 pt-6 md:pt-8">
        {aside !== undefined && (
          <aside
            aria-label="Zawężanie"
            className="hidden max-w-65 flex-[1_1_220px] flex-col gap-8 md:flex"
          >
            {aside}
          </aside>
        )}
        <section
          aria-label="Produkty"
          aria-busy={relisting}
          className={cx(
            "flex min-w-0 flex-[999_1_640px] flex-col gap-12 transition-opacity",
            relisting && "opacity-60",
          )}
        >
          {products.length > 0 ? <ProductGrid products={products} /> : empty}
          <ListingFooter page={params.page} last={lastPage} shown={products.length} total={total} />
        </section>
      </div>
    </main>
  );
}
