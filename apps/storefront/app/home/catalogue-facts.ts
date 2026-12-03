import type { Money } from "@multitenant/api-client";

import type { ProductSummary } from "~/catalogue/product";

export const FACTS_SAMPLE_SIZE = 48;

export interface CatalogueFacts {
  total: number;
  lowestPrice: Money | null;
  madeToOrder: number | null;
}

export function catalogueFacts(
  cheapestFirst: readonly Pick<ProductSummary, "price" | "availability">[],
  total: number,
): CatalogueFacts {
  const purchasable = cheapestFirst.filter((product) => product.availability !== "out_of_stock");
  const lowestPrice = purchasable.reduce<Money | null>(
    (lowest, { price }) => (lowest === null || price.amount < lowest.amount ? price : lowest),
    null,
  );
  const complete = cheapestFirst.length >= total;

  return {
    total,
    lowestPrice,
    madeToOrder: complete
      ? cheapestFirst.filter((product) => product.availability === "made_to_order").length
      : null,
  };
}
