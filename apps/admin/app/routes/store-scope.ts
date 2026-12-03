import { data, redirect } from "react-router";

import { adminOf } from "~/lib/admin.server";
import { commitStoreScope } from "~/lib/session.server";
import { parseStoreScope, sectionPath } from "~/lib/store-scope";

import type { Route } from "./+types/store-scope";

export async function action({ request, context }: Route.ActionArgs) {
  const { stores } = adminOf(context);
  const form = await request.formData();
  const storeId = parseStoreScope(
    form.get("store"),
    stores.map(({ id }) => id),
  );

  if (storeId === undefined) {
    throw data(null, { status: 422, statusText: "Unknown Store" });
  }

  return redirect(sectionPath(form.get("redirect_to")), {
    headers: { "Set-Cookie": await commitStoreScope(storeId) },
  });
}

export function loader() {
  return redirect("/");
}
