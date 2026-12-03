import { isApiError, unwrap } from "@multitenant/api-client";
import { isSameOrigin } from "@multitenant/session";
import { data, redirect } from "react-router";

import { signOutHeaders } from "~/lib/admin.server";
import { adminApi } from "~/lib/api.server";
import { commitSession, sessionFrom, tokenOf } from "~/lib/session.server";

import type { Route } from "./+types/logout";

export function loader() {
  return redirect("/");
}

async function revoke(request: Request, token: string): Promise<boolean> {
  try {
    await unwrap(
      adminApi({ request, token, storeId: null }).POST("/v1/admin/auth/logout", {
        signal: request.signal,
      }),
    );

    return true;
  } catch (error) {
    return isApiError(error, 401);
  }
}

export async function action({ request, url }: Route.ActionArgs) {
  if (!isSameOrigin(request, url)) {
    throw data(null, { status: 403, statusText: "Forbidden" });
  }

  const session = await sessionFrom(request);
  const token = tokenOf(session);

  if (token !== null && !(await revoke(request, token))) {
    session.flash("flash", {
      tone: "danger",
      message: "Nie udało się zakończyć sesji. Spróbuj wylogować się ponownie.",
    });

    return redirect("/", { headers: { "Set-Cookie": await commitSession(session) } });
  }

  return redirect("/login", { headers: await signOutHeaders(session) });
}
