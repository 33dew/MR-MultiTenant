import { data } from "react-router";

import {
  buildUrlset,
  pageEntries,
  parseSitemapFile,
  productEntries,
  siteOrigin,
} from "~/seo/site-files";
import { fetchProductPage, fetchSiteContent, textFile } from "~/seo/site-files.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/sitemap-file";

export async function loader({ context, request, params, url }: Route.LoaderArgs) {
  const file = parseSitemapFile(params.file);
  const storefront = storefrontOf(context);

  if (file === null) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  const content = await fetchSiteContent(storefront, request.signal);
  const origin = siteOrigin(storefront.store, url);

  if (file.kind === "pages") {
    return textFile(request, buildUrlset(origin, pageEntries(content)), "application/xml");
  }

  if (file.page > content.catalogue.products.last_page) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  const products = await fetchProductPage(storefront, file.page, request.signal);

  return textFile(request, buildUrlset(origin, productEntries(products)), "application/xml");
}
