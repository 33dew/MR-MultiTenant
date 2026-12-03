import { Link } from "react-router";

import { type ProductSummary, productHref, sortedImages } from "~/catalogue/product";
import { AvailabilityBadge } from "./availability-badge";
import { AddToCart } from "./cart/add-to-cart";
import { Price } from "./price";

export function ProductCard({ product }: { product: ProductSummary }) {
  const [image] = sortedImages(product.images);

  return (
    <div className="flex h-full flex-col gap-3">
      <Link
        to={productHref(product)}
        className="group flex flex-col gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <div className="aspect-square overflow-hidden rounded-lg border border-hairline bg-canvas-soft transition-shadow duration-200 group-hover:shadow-raised">
          {image === undefined ? null : (
            <img
              src={image.url}
              alt={image.alt ?? ""}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-body-lg text-ink group-hover:text-accent-text">{product.name}</h3>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Price money={product.price} className="text-body-lg font-medium text-ink" />
            <AvailabilityBadge value={product.availability} />
          </div>
        </div>
      </Link>
      {product.availability !== "out_of_stock" && (
        <AddToCart product={product} compact className="mt-auto" />
      )}
    </div>
  );
}

export function ProductGrid({ products }: { products: readonly ProductSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
