import { isSameOrigin, safeNextPath } from "@multitenant/session";
import { data, redirect } from "react-router";

import { parseColorScheme } from "~/lib/color-scheme";
import { nextPathOptions } from "~/lib/redirects";
import { commitColorScheme } from "~/lib/session.server";

import type { Route } from "./+types/color-scheme";

export async function action({ request, url }: Route.ActionArgs) {
  if (!isSameOrigin(request, url)) {
    throw data(null, { status: 403, statusText: "Forbidden" });
  }

  const form = await request.formData();

  return redirect(safeNextPath(form.get("redirect_to"), nextPathOptions), {
    headers: { "Set-Cookie": await commitColorScheme(parseColorScheme(form.get("scheme"))) },
  });
}

export function loader() {
  return redirect("/");
}
