import { Availability, Breadcrumbs, cx, StockAvailability, stockStatus } from "@multitenant/ui";
import { Link } from "react-router";

import { fetchProduct, fetchProducts } from "~/catalogue/catalogue.server";
import { categoryHref, categoryPath } from "~/catalogue/categories";
import { DEFAULT_SORT } from "~/catalogue/listing";
import {
  availabilityHeadline,
  availabilityNote,
  excerpt,
  productHref,
  sortedImages,
  workingDays,
} from "~/catalogue/product";
import { AddToCart } from "~/components/cart/add-to-cart";
import { JsonLd } from "~/components/json-ld";
import { Price } from "~/components/price";
import { ProductGrid, productStock } from "~/components/product-card";
import { ProductFaq, ProductSpecs } from "~/components/product-facts";
import { ProductGallery } from "~/components/product-gallery";
import { breadcrumbNode, faqNode, jsonLdGraph, productNode } from "~/seo/json-ld";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront, useStorePreset } from "~/store/use-storefront";

import type { Route } from "./+types/product";

const RELATED_COUNT = 4;

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const { api, categories } = storefrontOf(context);
  const [product, tree] = await Promise.all([
    fetchProduct(api, params.slug, request.signal),
    categories(),
  ]);
  const [primaryCategory] = product.categories ?? [];
  const path = primaryCategory === undefined ? [] : categoryPath(tree, primaryCategory.slug);
  const category = path.at(-1);
  const related =
    category === undefined
      ? []
      : (
          await fetchProducts(
            api,
            { category: category.slug, sort: DEFAULT_SORT, page: 1 },
            request.signal,
            RELATED_COUNT + 1,
          )
        ).data
          .filter((item) => item.id !== product.id)
          .slice(0, RELATED_COUNT);

  return { product, images: sortedImages(product.images), categoryPath: path, related };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  const product = loaderData?.product;

  return pageMeta(matches[0].loaderData?.store, {
    title: product?.meta_title ?? product?.name ?? "Produkt",
    description: product?.meta_description ?? excerpt(product?.description),
    path: product === undefined ? undefined : productHref(product),
    image: loaderData?.images[0]?.url,
    type: "product",
  });
}

export default function ProductPage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const preset = useStorePreset();
  const { product, images, categoryPath: path, related } = loaderData;
  const stock = productStock(product);
  const status = stockStatus(stock);
  const category = path.at(-1);
  const description = product.description?.trim() ?? "";
  const headline = availabilityHeadline(product);
  const note = availabilityNote(product, status === "low");
  const facts = [
    ...product.specs,
    ...(product.availability === "made_to_order" && product.lead_time_days !== null
      ? [{ label: "Czas realizacji", value: workingDays(product.lead_time_days) }]
      : []),
  ];
  const structuredData = jsonLdGraph([
    productNode(store, {
      name: product.name,
      path: productHref(product),
      sku: product.sku,
      description: product.meta_description ?? excerpt(product.description, 5000),
      images: images.map((image) => image.url),
      price: product.price,
      availability: product.availability,
      leadTimeDays: product.lead_time_days,
      specs: product.specs,
    }),
    breadcrumbNode(store, [
      { name: store.name, path: "/" },
      ...path.map((item) => ({ name: item.name, path: categoryHref(item) })),
      { name: product.name, path: productHref(product) },
    ]),
    faqNode(product.faq),
  ]);
  const purchase = (
    <AddToCart
      product={product}
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-line max-md:bg-surface max-md:px-4 max-md:pt-3 max-md:pb-4"
      formClassName="max-md:flex-nowrap"
    />
  );

  return (
    <main className="shell pt-4 max-md:pb-28 md:pt-8">
      <JsonLd data={structuredData} />
      <Breadcrumbs
        items={[
          { label: store.name, href: "/" },
          ...path.map((item) => ({ label: item.name, href: categoryHref(item) })),
          { label: product.name },
        ]}
      />
      <div className="mt-5 flex flex-wrap items-start gap-x-16 gap-y-8 md:mt-6">
        <div className="min-w-0 flex-[7_1_560px] max-md:-mx-4 max-md:flex-[1_1_100%]">
          <ProductGallery images={images} name={product.name} preset={preset} />
        </div>
        <section
          aria-labelledby="product-name"
          className="flex min-w-0 flex-[5_1_420px] flex-col gap-6 md:gap-7"
        >
          <div className="flex flex-col gap-3">
            <p className="mono text-xs text-ink-3">SKU {product.sku}</p>
            <h1
              id="product-name"
              className="heading text-[2.125rem] leading-none md:text-[2.75rem] lg:text-[3.25rem] preset-zabawki:lg:text-[3.75rem] preset-auto:lg:text-[2.75rem]"
            >
              {product.name}
            </h1>
            {description !== "" && (
              <p className="whitespace-pre-line text-ink-2 preset-zabawki:text-lg">{description}</p>
            )}
          </div>
          <div
            className={cx(
              "flex flex-col gap-4",
              preset === "zabawki"
                ? "rounded-md border-2 border-ink bg-surface p-5 sm:px-6"
                : "border-y border-line py-6 preset-auto:border-y-2 preset-auto:border-ink",
            )}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <Price
                money={product.price}
                className="price text-[1.625rem] md:text-[2.25rem] preset-auto:md:text-[2.125rem]"
              />
              {preset !== "druk" && (
                <StockAvailability stock={stock} className="text-[0.9375rem]" />
              )}
            </div>
            {preset === "druk" ? (
              <div
                className={cx(
                  "flex flex-col gap-1.5 rounded-sm px-4 py-3.5",
                  status === "order" ? "bg-accent-soft" : "bg-sunk",
                )}
              >
                {headline === null ? (
                  <StockAvailability stock={stock} className="text-[0.9375rem]" />
                ) : (
                  <Availability status="order" className="text-[0.9375rem]">
                    {headline}
                  </Availability>
                )}
                <p className="m-0 text-sm text-ink-2">{note}</p>
              </div>
            ) : (
              <p className="m-0 text-sm text-ink-2">{note}</p>
            )}
            {purchase}
          </div>
          {facts.length > 0 && <ProductSpecs specs={facts} />}
          {product.faq.length > 0 && <ProductFaq questions={product.faq} />}
        </section>
      </div>
      {category !== undefined && related.length > 0 && (
        <section aria-labelledby="related" className="mt-20 md:mt-30">
          <div className="mb-7 flex flex-wrap items-baseline justify-between gap-4 border-b border-ink pb-4">
            <h2 id="related" className="heading text-h3 md:text-h2">
              Więcej z kategorii {category.name}
            </h2>
            <Link to={categoryHref(category)} className="link text-sm text-ink">
              Wszystkie: {category.name}
            </Link>
          </div>
          <ProductGrid products={related} />
        </section>
      )}
    </main>
  );
}
