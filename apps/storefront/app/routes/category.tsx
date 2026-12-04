import { EmptyState } from "@multitenant/ui";
import { data } from "react-router";

import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { categoryHref, categoryPath } from "~/catalogue/categories";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { CategoryChips, CategorySideNav, categoryLinks } from "~/components/category-links";
import { ProductListing } from "~/components/product-listing";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/category";

export async function loader({ context, request, url, params }: Route.LoaderArgs) {
  const { api, store, categories: storeCategories } = storefrontOf(context);
  const listParams = parseListParams(url.searchParams);
  const [categories, products] = await Promise.all([
    storeCategories(),
    fetchProducts(api, { ...listParams, category: params.slug }, request.signal),
  ]);
  redirectBeyondLastPage(url, products.meta);
  const path = categoryPath(categories, params.slug);
  const category = path.at(-1);

  if (category === undefined) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return {
    path,
    category,
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
    params: listParams,
    description: `${category.name} w sklepie ${store.name}.`,
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  const page = loaderData?.params.page ?? 1;

  return pageMeta(matches[0].loaderData?.store.name, {
    title: `${loaderData?.category.name ?? "Kategoria"}${page > 1 ? ` – strona ${page}` : ""}`,
    description: loaderData?.description,
  });
}

export default function CategoryPage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const { path, category, products, total, lastPage, params } = loaderData;
  const links = categoryLinks(path);

  return (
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
      chips={links === null ? undefined : <CategoryChips links={links} />}
      aside={links === null ? undefined : <CategorySideNav links={links} current={category} />}
      products={products}
      params={params}
      total={total}
      lastPage={lastPage}
      empty={
        <EmptyState eyebrow="0 produktów" title="Brak produktów w tej kategorii">
          Zajrzyj do innych kategorii albo wróć tu później.
        </EmptyState>
      }
    />
  );
}
