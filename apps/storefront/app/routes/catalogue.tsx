import { fetchProducts, redirectBeyondLastPage } from "~/catalogue/catalogue.server";
import { parseListParams } from "~/catalogue/listing";
import { pageMeta } from "~/catalogue/meta";
import { Breadcrumbs } from "~/components/breadcrumbs";
import { EmptyState } from "~/components/empty-state";
import { ProductListing } from "~/components/product-listing";
import { storefrontOf } from "~/store/storefront.server";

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
    title: `Katalog${page > 1 ? ` – strona ${page}` : ""}`,
    description: loaderData?.description,
  });
}

export default function CataloguePage({ loaderData }: Route.ComponentProps) {
  const { products, total, lastPage, params } = loaderData;

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-4">
        <Breadcrumbs items={[{ label: "Strona główna", to: "/" }, { label: "Katalog" }]} />
        <h1 className="text-display-lg">Katalog</h1>
      </header>
      <ProductListing
        products={products}
        params={params}
        total={total}
        lastPage={lastPage}
        empty={
          <EmptyState title="Katalog jest pusty">
            Ten sklep nie ma jeszcze produktów w ofercie.
          </EmptyState>
        }
      />
    </main>
  );
}
