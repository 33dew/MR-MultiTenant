import { buttonClassName } from "@multitenant/ui";
import { data, Link } from "react-router";

import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { categoryHref, categoryPath, childrenOf } from "~/catalogue/categories";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { Breadcrumbs } from "~/components/breadcrumbs";
import { EmptyState } from "~/components/empty-state";
import { ProductListing } from "~/components/product-listing";
import { storefrontOf } from "~/store/storefront.server";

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
  const { path, category, products, total, lastPage, params } = loaderData;
  const children = childrenOf(category);

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-4">
        <Breadcrumbs
          items={[
            { label: "Strona główna", to: "/" },
            ...path.map((item, index) =>
              index === path.length - 1
                ? { label: item.name }
                : { label: item.name, to: categoryHref(item) },
            ),
          ]}
        />
        <h1 className="text-display-lg">{category.name}</h1>
        {children.length > 0 && (
          <nav aria-label="Podkategorie">
            <ul className="flex flex-wrap gap-2">
              {children.map((child) => (
                <li key={child.id}>
                  <Link
                    to={categoryHref(child)}
                    className={buttonClassName({ variant: "secondary", size: "sm" })}
                  >
                    {child.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <ProductListing
        products={products}
        params={params}
        total={total}
        lastPage={lastPage}
        empty={
          <EmptyState title="Brak produktów w tej kategorii">
            Zajrzyj do innych kategorii albo wróć tu później.
          </EmptyState>
        }
      />
    </main>
  );
}
