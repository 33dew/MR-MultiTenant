import {
  ProductCard as Card,
  ProductGrid as Grid,
  StockAvailability,
  type StockState,
  stockStatus,
} from "@multitenant/ui";

import { type ProductSummary, productHref, sortedImages } from "~/catalogue/product";

import { Price } from "./price";

export function productStock(
  product: Pick<ProductSummary, "availability" | "stock_quantity" | "lead_time_days">,
): StockState {
  return {
    availability: product.availability,
    stockQuantity: product.stock_quantity,
    leadTimeDays: product.lead_time_days,
  };
}

export function ProductCard({ product }: { product: ProductSummary }) {
  const [image] = sortedImages(product.images);
  const stock = productStock(product);

  return (
    <Card
      href={productHref(product)}
      name={product.name}
      price={<Price money={product.price} />}
      availability={<StockAvailability stock={stock} />}
      image={image === undefined ? null : { src: image.url, alt: image.alt }}
      unavailable={stockStatus(stock) === "out"}
    />
  );
}

export function ProductGrid({ products }: { products: readonly ProductSummary[] }) {
  return (
    <Grid>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </Grid>
  );
}
