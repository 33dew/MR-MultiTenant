import { Button } from "@multitenant/ui";

import { fetchProduct } from "~/catalogue/catalogue.server";
import { categoryHref, categoryPath } from "~/catalogue/categories";
import { pageMeta } from "~/catalogue/meta";
import { excerpt, sortedImages } from "~/catalogue/product";
import { AvailabilityBadge } from "~/components/availability-badge";
import { Breadcrumbs, type Crumb } from "~/components/breadcrumbs";
import { Price } from "~/components/price";
import { ProductGallery } from "~/components/product-gallery";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/product";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, categories } = storefrontOf(context);
  const [product, tree] = await Promise.all([
    fetchProduct(api, params.slug, request.signal),
    categories(),
  ]);
  const [primaryCategory] = product.categories ?? [];

  return {
    product,
    images: sortedImages(product.images),
    categoryPath: primaryCategory === undefined ? [] : categoryPath(tree, primaryCategory.slug),
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, {
    title: loaderData?.product.name ?? "Produkt",
    description: excerpt(loaderData?.product.description),
  });
}

export default function ProductPage({ loaderData }: Route.ComponentProps) {
  const { product, images, categoryPath: path } = loaderData;
  const crumbs: Crumb[] = [
    { label: "Strona główna", to: "/" },
    ...path.map((category) => ({ label: category.name, to: categoryHref(category) })),
    { label: product.name },
  ];
  const purchasable = product.availability !== "out_of_stock";

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={images} name={product.name} />
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-display-lg">{product.name}</h1>
            <p className="text-caption text-ink-mute">SKU {product.sku}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Price money={product.price} className="text-display-md text-ink" />
            <AvailabilityBadge value={product.availability} />
          </div>
          <div className="flex flex-col gap-2">
            <Button
              disabled
              aria-describedby="cart-note"
              className="w-full sm:w-auto sm:self-start"
            >
              Dodaj do koszyka
            </Button>
            <p id="cart-note" className="text-caption text-ink-mute">
              {purchasable
                ? "Koszyk będzie dostępny wkrótce."
                : "Produkt jest chwilowo niedostępny."}
            </p>
          </div>
          {product.description !== null && product.description.trim() !== "" && (
            <section
              aria-labelledby="product-description"
              className="flex flex-col gap-3 border-t border-hairline pt-6"
            >
              <h2 id="product-description" className="text-heading-sm">
                Opis
              </h2>
              <p className="text-body-lg whitespace-pre-line text-ink-secondary">
                {product.description}
              </p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
