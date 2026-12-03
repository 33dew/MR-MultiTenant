import type { ReactNode } from "react";

import { type ListParams, productCountLabel } from "~/catalogue/listing";
import type { ProductSummary } from "~/catalogue/product";

import { Pagination, SortLinks } from "./listing-controls";
import { ProductGrid } from "./product-card";

export interface ProductListingProps {
  products: readonly ProductSummary[];
  params: ListParams;
  total: number;
  lastPage: number;
  empty: ReactNode;
}

export function ProductListing({ products, params, total, lastPage, empty }: ProductListingProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-body-sm text-ink-mute tabular-nums" aria-live="polite">
          {productCountLabel(total)}
        </p>
        {total > 0 && <SortLinks current={params.sort} />}
      </div>
      {products.length > 0 ? <ProductGrid products={products} /> : empty}
      <Pagination current={params.page} last={lastPage} />
    </div>
  );
}
