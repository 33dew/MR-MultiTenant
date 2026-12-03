import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { parseListParams, parseSearchQuery } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { EmptyState } from "~/components/empty-state";
import { ProductListing } from "~/components/product-listing";
import { SearchForm } from "~/components/search-form";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/search";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const searchParams = url.searchParams;
  const query = parseSearchQuery(searchParams);
  const params = parseListParams(searchParams);

  if (query === "") {
    return { query, params, products: [], total: 0, lastPage: 1 };
  }

  const products = await fetchProducts(
    storefrontOf(context).api,
    { ...params, search: query },
    request.signal,
  );
  redirectBeyondLastPage(url, products.meta);

  return {
    query,
    params,
    products: products.data,
    total: products.meta.total,
    lastPage: products.meta.last_page,
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs): Route.MetaDescriptors {
  const query = loaderData?.query ?? "";

  return pageMeta(matches[0].loaderData?.store.name, {
    title: query === "" ? "Wyszukiwanie" : `Wyniki dla „${query}”`,
    description: "Wyszukiwanie produktów w sklepie.",
    noindex: true,
  });
}

export default function SearchPage({ loaderData }: Route.ComponentProps) {
  const { query, params, products, total, lastPage } = loaderData;

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-4">
        <h1 className="text-display-lg">
          {query === "" ? "Wyszukiwanie" : <>Wyniki dla „{query}”</>}
        </h1>
        <SearchForm className="max-w-xl md:hidden" />
      </header>
      {query === "" ? (
        <EmptyState title="Czego szukasz?">
          Wpisz nazwę produktu albo jej fragment w polu wyszukiwania.
        </EmptyState>
      ) : (
        <ProductListing
          products={products}
          params={params}
          total={total}
          lastPage={lastPage}
          empty={
            <EmptyState title="Nic nie znaleźliśmy">
              Spróbuj krótszej frazy albo innego słowa.
            </EmptyState>
          }
        />
      )}
    </main>
  );
}
