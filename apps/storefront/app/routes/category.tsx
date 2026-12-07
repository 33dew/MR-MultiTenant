import { EmptyState } from "@multitenant/ui";
import { data } from "react-router";

import {
  fetchProducts,
  redirectBeyondLastPage,
  redirectRenamed,
  redirectToCanonical,
} from "~/catalogue/catalogue.server";
import { categoryHref, categoryPath } from "~/catalogue/categories";
import { filtersSearch, listingSeo, parseListFilters, parseListParams } from "~/catalogue/listing";
import { excerpt, productHref } from "~/catalogue/product";
import { CategoryChips, CategorySideNav, categoryLinks } from "~/components/category-links";
import { JsonLd } from "~/components/json-ld";
import { ProductListing } from "~/components/product-listing";
import { breadcrumbNode, collectionNode, jsonLdGraph } from "~/seo/json-ld";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/category";

export async function loader({ context, request, url, params }: Route.LoaderArgs) {
  const { api, store, categories: storeCategories } = storefrontOf(context);
  const listParams = parseListParams(url.searchParams);
  const filters = parseListFilters(url.searchParams);
  const path = categoryPath(await storeCategories(), params.slug);
  const category = path.at(-1);

  if (category === undefined) {
    await redirectRenamed(api, "categories", params.slug, request.signal, url.search);
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  const canonicalPath = categoryHref(category);
  redirectToCanonical(url, canonicalPath);

  const products = await fetchProducts(
    api,
    { ...listParams, category: category.slug, filters },
    request.signal,
  );
  redirectBeyondLastPage(url, products.meta);

  return {
    path,
    category,
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
    firstPosition: products.meta.from ?? 1,
    facets: products.meta.facets,
    params: listParams,
    filters,
    seo: listingSeo(canonicalPath, listParams, filters),
    description:
      category.meta_description ??
      excerpt(category.description) ??
      `${category.name} w sklepie ${store.name}.`,
  };
}

export function meta({ loaderData, matches, location }: Route.MetaArgs): Route.MetaDescriptors {
  const page = loaderData?.params.page ?? 1;
  const title = loaderData?.category.meta_title ?? loaderData?.category.name ?? "Kategoria";

  return pageMeta(matches[0].loaderData?.store, {
    title: `${title}${page > 1 ? ` – strona ${page}` : ""}`,
    description: loaderData?.description,
    path: `${location.pathname}${location.search}`,
    canonicalPath: loaderData?.seo.canonicalPath,
    noindex: loaderData?.seo.noindex,
  });
}

export default function CategoryPage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const { path, category, products, total, lastPage, params, filters, facets, firstPosition } =
    loaderData;
  const links = categoryLinks(path);
  const counts = new Map(facets.categories.map((item) => [item.slug, item.count]));
  const search = filtersSearch(filters);
  const description = category.description?.trim() ?? "";
  const structuredData = jsonLdGraph([
    breadcrumbNode(store, [
      { name: store.name, path: "/" },
      ...path.map((item) => ({ name: item.name, path: categoryHref(item) })),
    ]),
    collectionNode(
      store,
      {
        name: category.name,
        path: categoryHref(category),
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
        crumbs={[
          { label: store.name, href: "/" },
          ...path.map((item, index) =>
            index === path.length - 1
              ? { label: item.name }
              : { label: item.name, href: categoryHref(item) },
          ),
        ]}
        title={category.name}
        intro={description === "" ? undefined : <p className="max-w-prose">{description}</p>}
        chips={
          links === null ? undefined : (
            <CategoryChips links={links} counts={counts} search={search} />
          )
        }
        aside={
          links === null ? undefined : (
            <CategorySideNav links={links} current={category} counts={counts} search={search} />
          )
        }
        products={products}
        params={params}
        total={total}
        lastPage={lastPage}
        filtering={{ filters, facets }}
        empty={
          <EmptyState eyebrow="0 produktów" title="Brak produktów w tej kategorii">
            Zajrzyj do innych kategorii albo wróć tu później.
          </EmptyState>
        }
      />
    </>
  );
}
