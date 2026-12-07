import { Breadcrumbs, buttonClassName } from "@multitenant/ui";
import { Link } from "react-router";

import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { categoryHref } from "~/catalogue/categories";
import { parseListFilters, parseListParams, parseSearchQuery } from "~/catalogue/listing";
import { useCategories } from "~/catalogue/use-categories";
import { ProductListing } from "~/components/product-listing";
import { SearchForm } from "~/components/search-form";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/search";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const searchParams = url.searchParams;
  const query = parseSearchQuery(searchParams);
  const params = parseListParams(searchParams);
  const filters = parseListFilters(searchParams);

  if (query === "") {
    return { query, params, filters, products: [], total: 0, lastPage: 1, facets: null };
  }

  const products = await fetchProducts(
    storefrontOf(context).api,
    { ...params, search: query, filters },
    request.signal,
  );
  redirectBeyondLastPage(url, products.meta);

  return {
    query,
    params,
    filters,
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
    facets: products.meta.facets,
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  const query = loaderData?.query ?? "";

  return pageMeta(matches[0].loaderData?.store, {
    title: query === "" ? "Wyszukiwanie" : `Wyniki dla „${query}”`,
    description: "Wyszukiwanie produktów w sklepie.",
    noindex: true,
  });
}

function Suggestions() {
  const categories = useCategories();

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">Spróbuj krótszej frazy albo innego słowa.</p>
      {categories.length > 0 && (
        <nav aria-label="Kategorie do przejrzenia" className="flex flex-col gap-2.5">
          <p className="eyebrow text-ink-2">Może przejrzysz kategorie</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  to={categoryHref(category)}
                  className={buttonClassName({ variant: "secondary", size: "sm" })}
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

export default function SearchPage({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const { query, params, filters, products, total, lastPage, facets } = loaderData;
  const form = <SearchForm label="Czego szukasz?" hideLabel className="mt-2 max-w-xl" />;

  if (query === "") {
    return (
      <main className="shell flex flex-col gap-6 pt-6 md:pt-10">
        <Breadcrumbs items={[{ label: store.name, href: "/" }, { label: "Wyszukiwanie" }]} />
        <h1 className="heading text-h2 md:text-h1">Czego szukasz?</h1>
        <SearchForm label="Fraza" hideLabel className="max-w-xl" />
        <p className="text-ink-2">Wpisz nazwę produktu albo jej fragment.</p>
      </main>
    );
  }

  return (
    <ProductListing
      crumbs={[{ label: store.name, href: "/" }, { label: "Wyszukiwanie" }]}
      title={total === 0 ? <>Brak wyników dla „{query}”</> : <>Wyniki dla „{query}”</>}
      intro={form}
      products={products}
      params={params}
      total={total}
      lastPage={lastPage}
      filtering={facets === null ? undefined : { filters, facets }}
      empty={<Suggestions />}
    />
  );
}
