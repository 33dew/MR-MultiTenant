import { PageRender } from "@multitenant/blocks";

import { pageMeta } from "~/catalogue/meta";
import { loadHomePage } from "~/home/page.server";
import { storefrontOf } from "~/store/storefront.server";
import { useStorefront } from "~/store/use-storefront";

import type { Route } from "./+types/home";

export function loader({ context, request }: Route.LoaderArgs) {
  return loadHomePage(storefrontOf(context), request.signal);
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const name = matches[0].loaderData?.store.name;

  if (name === undefined) {
    return [];
  }

  return [
    ...pageMeta(name, {
      title: name,
      description: `Sklep internetowy ${name}: produkty i kategorie.`,
    }),
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: name },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const store = useStorefront();
  const opensWithHero = loaderData.page.content[0]?.type === "Hero";

  return (
    <main className="flex flex-col">
      {!opensWithHero && <h1 className="sr-only">{loaderData.title ?? store.name}</h1>}
      <PageRender page={loaderData.page} data={loaderData.data} />
    </main>
  );
}
