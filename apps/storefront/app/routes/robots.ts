import { buildRobots, siteOrigin } from "~/seo/site-files";
import { textFile } from "~/seo/site-files.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/robots";

export function loader({ context, request, url }: Route.LoaderArgs) {
  const { store } = storefrontOf(context);

  return textFile(request, buildRobots(siteOrigin(store, url), store.seo.indexable), "text/plain");
}
