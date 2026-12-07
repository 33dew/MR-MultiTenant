import { redirect } from "react-router";

import { NEWSLETTER_UNSUBSCRIBE_PATH, readOneClickUnsubscribe } from "~/newsletter/newsletter";
import { unsubscribeNewsletter } from "~/newsletter/newsletter.server";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/newsletter-one-click";

export function loader({ url }: Route.LoaderArgs) {
  return redirect(`${NEWSLETTER_UNSUBSCRIBE_PATH}${url.search}`);
}

export async function action({ request, context, url }: Route.ActionArgs) {
  const oneClick = await readOneClickUnsubscribe(request, url);

  if (!oneClick.ok) {
    return emptyResponse(oneClick.status, oneClick.status === 405 ? { Allow: "GET, POST" } : {});
  }

  const unsubscribed = await unsubscribeNewsletter(
    storefrontOf(context).api,
    oneClick.token,
    request.signal,
  );

  return emptyResponse(unsubscribed ? 200 : 404);
}

function emptyResponse(status: number, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
