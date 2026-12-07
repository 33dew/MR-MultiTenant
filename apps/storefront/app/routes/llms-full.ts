import {
  buildLlms,
  LLMS_FULL_MAX_BYTES,
  linesWithinBudget,
  productLine,
  siteOrigin,
} from "~/seo/site-files";
import { fetchSiteContent, productPages, textFile } from "~/seo/site-files.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/llms-full";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const storefront = storefrontOf(context);
  const { store } = storefront;
  const origin = siteOrigin(store, url);
  const content = await fetchSiteContent(storefront, request.signal);
  const lines: string[] = [];
  let budget = LLMS_FULL_MAX_BYTES;

  for await (const products of productPages(storefront, content, request.signal)) {
    const fitted = linesWithinBudget(
      products.map((product) => productLine(origin, product, store.locale)),
      budget,
    );
    lines.push(...fitted.lines);
    budget -= fitted.bytes;

    if (!fitted.complete) {
      break;
    }
  }

  return textFile(
    request,
    buildLlms(origin, store, content, { lines, total: content.catalogue.products.total }),
    "text/markdown",
  );
}
