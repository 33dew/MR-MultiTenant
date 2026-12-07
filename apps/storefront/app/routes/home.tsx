import { PageRender } from "@multitenant/blocks";

import { JsonLd } from "~/components/json-ld";
import { SEARCH_PATH } from "~/components/search-form";
import { loadHomePage } from "~/home/page.server";
import { jsonLdGraph, organizationNode, websiteNode } from "~/seo/json-ld";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/home";

export function loader({ context, request }: Route.LoaderArgs) {
  return loadHomePage(storefrontOf(context), request.signal);
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const store = matches[0].loaderData?.store;

  if (store === undefined) {
    return [];
  }

  return pageMeta(store, {
    title: store.name,
    description: store.seo.description ?? `Sklep internetowy ${store.name}: produkty i kategorie.`,
    path: "/",
  });
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const opensWithHero = loaderData.page.content[0]?.type === "Hero";

  return (
    <main className="flex flex-col">
      <JsonLd data={jsonLdGraph([organizationNode(store), websiteNode(store, SEARCH_PATH)])} />
      {!opensWithHero && <h1 className="sr-only">{loaderData.title ?? store.name}</h1>}
      <PageRender page={loaderData.page} data={loaderData.data} />
    </main>
  );
}
