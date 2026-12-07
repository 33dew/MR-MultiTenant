import { adminOf, notFound, orRouteError } from "~/lib/admin.server";
import { exportSubscribers } from "~/newsletter/newsletter.server";
import { parseNewsletterFilters } from "~/newsletter/newsletter-data";

import type { Route } from "./+types/newsletter.export";

export async function loader({ context, params, request, url }: Route.LoaderArgs) {
  const { api, stores } = adminOf(context);
  const store = stores.find((item) => String(item.id) === params.storeId);

  if (store === undefined) {
    notFound();
  }

  const csv = await orRouteError(
    exportSubscribers(api, store.id, parseNewsletterFilters(url.searchParams), request.signal),
  );

  return new Response(csv.body, {
    headers: {
      "Content-Type": csv.headers.get("Content-Type") ?? "text/csv; charset=UTF-8",
      "Content-Disposition":
        csv.headers.get("Content-Disposition") ?? 'attachment; filename="newsletter.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
