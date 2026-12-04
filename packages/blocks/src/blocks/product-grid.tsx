import {
  formatMoney,
  ProductCard,
  ProductGrid as Grid,
  ProductImage,
  StockAvailability,
  stockStatus,
  UiLink,
} from "@multitenant/ui";
import { useId } from "react";

import { anchorId, blockList, blockProduct } from "../data";
import { gridLimit, manualProducts, productListKey } from "../sources";
import type { BlockData, BlockProduct, ProductGridProps } from "../types";
import { present, Section, SectionHeading } from "./shared";

export function gridProducts(props: Partial<ProductGridProps>, data: BlockData): BlockProduct[] {
  const key = productListKey(props);
  const slugs =
    props.source === "manual" ? manualProducts(props) : key === null ? [] : blockList(data, key);

  return slugs
    .map((slug) => blockProduct(data, slug))
    .filter((product): product is BlockProduct => product !== null)
    .slice(0, gridLimit(props.limit));
}

function stock(product: BlockProduct) {
  return { availability: product.availability, stockQuantity: product.stockQuantity };
}

function Row({ product, locale }: { product: BlockProduct; locale: string }) {
  return (
    <li className="flex">
      <UiLink
        href={product.href}
        className="group flex flex-1 gap-4 border-r border-b border-line bg-surface p-4 text-ink no-underline"
      >
        <ProductImage
          src={product.image?.src}
          alt={product.image?.alt ?? ""}
          className="size-24! shrink-0 rounded-none sm:size-35!"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-base font-[650] group-hover:underline group-hover:underline-offset-3">
            {product.name}
          </span>
          <span className="mt-auto flex flex-wrap items-baseline justify-between gap-2">
            <span className="price">{formatMoney(product.price, locale)}</span>
            <StockAvailability stock={stock(product)} />
          </span>
        </span>
      </UiLink>
    </li>
  );
}

export function ProductGrid({ data, ...props }: ProductGridProps & { data: BlockData }) {
  const headingId = useId();
  const products = gridProducts(props, data);

  if (products.length === 0) {
    return null;
  }

  return (
    <Section
      id={anchorId(props.title ?? "")}
      labelledBy={present(props.title) ? headingId : undefined}
      className="shell"
    >
      {present(props.title) && (
        <SectionHeading
          id={headingId}
          title={props.title}
          linkLabel={props.linkLabel}
          linkHref={props.linkHref}
          className={data.preset === "auto" ? "border-b-2 border-ink pb-3.5" : undefined}
        />
      )}
      {data.preset === "auto" ? (
        <ul className="m-0 grid list-none grid-cols-1 border-t border-l border-line p-0 md:grid-cols-[repeat(auto-fill,minmax(23.75rem,1fr))]">
          {products.map((product) => (
            <Row key={product.slug} product={product} locale={data.locale} />
          ))}
        </ul>
      ) : (
        <Grid>
          {products.map((product, index) => (
            <li key={product.slug}>
              <ProductCard
                href={product.href}
                name={product.name}
                price={formatMoney(product.price, data.locale)}
                availability={<StockAvailability stock={stock(product)} />}
                image={product.image}
                tint={data.preset === "zabawki" ? (((index % 4) + 1) as 1 | 2 | 3 | 4) : undefined}
                unavailable={stockStatus(stock(product)) === "out"}
              />
            </li>
          ))}
        </Grid>
      )}
    </Section>
  );
}
