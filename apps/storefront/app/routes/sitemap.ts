import {
  buildSitemapIndex,
  buildUrlset,
  pageEntries,
  productEntries,
  type SitemapEntry,
  sitemapPlan,
  siteOrigin,
} from "~/seo/site-files";
import { fetchSiteContent, productPages, textFile } from "~/seo/site-files.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/sitemap";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const storefront = storefrontOf(context);
  const origin = siteOrigin(storefront.store, url);
  const content = await fetchSiteContent(storefront, request.signal);
  const plan = sitemapPlan(content);

  if (plan.kind === "index") {
    return textFile(
      request,
      buildSitemapIndex(origin, plan.files, content.catalogue.updated_at),
      "application/xml",
    );
  }

  const entries: SitemapEntry[] = pageEntries(content);

  for await (const products of productPages(storefront, content, request.signal)) {
    entries.push(...productEntries(products));
  }

  return textFile(request, buildUrlset(origin, entries), "application/xml");
}
