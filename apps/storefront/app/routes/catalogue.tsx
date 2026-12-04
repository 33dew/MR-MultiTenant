import { EmptyState } from "@multitenant/ui";

import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { ProductListing } from "~/components/product-listing";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/catalogue";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = storefrontOf(context);
  const params = parseListParams(url.searchParams);
  const products = await fetchProducts(api, params, request.signal);

  redirectBeyondLastPage(url, products.meta);

  return {
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
    params,
    description: `Wszystkie produkty sklepu ${store.name}.`,
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  const page = loaderData?.params.page ?? 1;

  return pageMeta(matches[0].loaderData?.store.name, {
    title: `${loaderData?.params.sort === "newest" ? "Nowości" : "Wszystkie produkty"}${page > 1 ? ` – strona ${page}` : ""}`,
    description: loaderData?.description,
  });
}

export default function CataloguePage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const { products, total, lastPage, params } = loaderData;
  const title = params.sort === "newest" ? "Nowości" : "Wszystkie produkty";

  return (
    <ProductListing
      crumbs={[{ label: store.name, href: "/" }, { label: title }]}
      title={title}
      products={products}
      params={params}
      total={total}
      lastPage={lastPage}
      empty={
        <EmptyState eyebrow="0 produktów" title="Katalog jest pusty">
          Ten sklep nie ma jeszcze produktów w ofercie.
        </EmptyState>
      }
    />
  );
}
