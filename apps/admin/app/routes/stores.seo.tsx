import { unwrap } from "@multitenant/api-client";

import { adminOf, formFailure, orRouteError, redirectWithFlash } from "~/lib/admin.server";
import { crumbs } from "~/lib/crumbs";
import { parseStoreSeoForm } from "~/lib/forms";
import { pageTitle } from "~/navigation";
import { storeHost } from "~/seo/search-preview";
import { StoreSeoForm } from "~/stores/store-seo-form";
import { storeById } from "~/stores/stores.server";

import type { Route } from "./+types/stores.seo";

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const { api, stores } = adminOf(context);
  const store = storeById(stores, params.id);
  const { data: seo } = await orRouteError(
    unwrap(
      api.GET("/v1/admin/stores/{store}/seo", {
        params: { path: { store: store.id } },
        signal: request.signal,
      }),
    ),
  );

  return {
    store: { id: store.id, name: store.name, logoUrl: store.logo_url, host: storeHost(store) },
    seo,
  };
}

export const handle = crumbs<Route.ComponentProps["loaderData"]>(({ store }) => [
  { label: store.name, href: `/stores/${store.id}` },
  { label: "SEO" },
]);

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: pageTitle(`SEO · ${loaderData?.store.name ?? "Sklep"}`) }];
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const { api, session, stores } = adminOf(context);
  const store = storeById(stores, params.id);
  const form = await request.formData();

  try {
    await unwrap(
      api.PATCH("/v1/admin/stores/{store}/seo", {
        params: { path: { store: store.id } },
        body: parseStoreSeoForm(form),
      }),
    );

    return redirectWithFlash(session, `/stores/${store.id}/seo`, {
      tone: "success",
      message: "Zapisano ustawienia SEO.",
    });
  } catch (error) {
    return formFailure(error, form);
  }
}

export default function StoreSeo({ loaderData, actionData }: Route.ComponentProps) {
  const { store, seo } = loaderData;

  return <StoreSeoForm key={store.id} store={store} seo={seo} failure={actionData} />;
}
