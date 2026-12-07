import { buildLlms, siteOrigin } from "~/seo/site-files";
import { fetchSiteContent, textFile } from "~/seo/site-files.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/llms";

export async function loader({ context, request, url }: Route.LoaderArgs) {
  const storefront = storefrontOf(context);
  const content = await fetchSiteContent(storefront, request.signal);

  return textFile(
    request,
    buildLlms(siteOrigin(storefront.store, url), storefront.store, content, null),
    "text/markdown",
  );
}
