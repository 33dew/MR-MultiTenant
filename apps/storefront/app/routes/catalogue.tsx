import { EmptyState } from "@multitenant/ui";

import {
  fetchProducts,
  redirectBeyondLastPage,
  redirectToCanonical,
} from "~/catalogue/catalogue.server";
import { CATALOGUE_PATH, listingSeo, parseListFilters, parseListParams } from "~/catalogue/listing";
import { productHref } from "~/catalogue/product";
import { JsonLd } from "~/components/json-ld";
import { ProductListing } from "~/components/product-listing";
import { breadcrumbNode, collectionNode, jsonLdGraph } from "~/seo/json-ld";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/catalogue";

function catalogueTitle(sort: string | undefined): string {
  return sort === "newest" ? "Nowości" : "Wszystkie produkty";
}

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const { api, store } = storefrontOf(context);
  redirectToCanonical(url, CATALOGUE_PATH);

  const params = parseListParams(url.searchParams);
  const filters = parseListFilters(url.searchParams);
  const products = await fetchProducts(api, { ...params, filters }, request.signal);

  redirectBeyondLastPage(url, products.meta);

  return {
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
    firstPosition: products.meta.from ?? 1,
    facets: products.meta.facets,
    params,
    filters,
    seo: listingSeo(CATALOGUE_PATH, params, filters),
    description: `Wszystkie produkty sklepu ${store.name}.`,
  };
}

export function meta({ loaderData, matches, location }: Route.MetaArgs): Route.MetaDescriptors {
  const page = loaderData?.params.page ?? 1;

  return pageMeta(matches[0].loaderData?.store, {
    title: `${catalogueTitle(loaderData?.params.sort)}${page > 1 ? ` – strona ${page}` : ""}`,
    description: loaderData?.description,
    path: `${location.pathname}${location.search}`,
    canonicalPath: loaderData?.seo.canonicalPath,
    noindex: loaderData?.seo.noindex,
  });
}

export default function CataloguePage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const { products, total, lastPage, params, filters, facets, firstPosition } = loaderData;
  const title = catalogueTitle(params.sort);
  const structuredData = jsonLdGraph([
    breadcrumbNode(store, [
      { name: store.name, path: "/" },
      { name: title, path: CATALOGUE_PATH },
    ]),
    collectionNode(
      store,
      {
        name: title,
        path: CATALOGUE_PATH,
        description: loaderData.description,
        total,
        firstPosition,
      },
      products.map((product) => ({ name: product.name, path: productHref(product) })),
    ),
  ]);

  return (
    <>
      <JsonLd data={structuredData} />
      <ProductListing
        crumbs={[{ label: store.name, href: "/" }, { label: title }]}
        title={title}
        products={products}
        params={params}
        total={total}
        lastPage={lastPage}
        filtering={{ filters, facets }}
        empty={
          <EmptyState eyebrow="0 produktów" title="Katalog jest pusty">
            Ten sklep nie ma jeszcze produktów w ofercie.
          </EmptyState>
        }
      />
    </>
  );
}
