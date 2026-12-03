import { isApiError, unwrap } from "@multitenant/api-client";
import { isSameOrigin } from "@multitenant/session";
import { data, redirect } from "react-router";

import { ACCOUNT_PATH } from "~/account/paths";
import { customerOf } from "~/store/storefront.server";

import type { Route } from "./+types/logout";

export function loader() {
  return redirect(ACCOUNT_PATH);
}

export async function action({ request, context, url }: Route.ActionArgs) {
  if (!isSameOrigin(request, url)) {
    throw data(null, { status: 403, statusText: "Forbidden" });
  }

  const customer = customerOf(context);

  if (customer.signedIn) {
    try {
      await unwrap(customer.api.POST("/v1/auth/logout", { signal: request.signal }));
    } catch (error) {
      if (!isApiError(error, 401)) {
        customer.flash({
          tone: "danger",
          message: "Nie udało się wylogować. Spróbuj ponownie za chwilę.",
        });

        return redirect(ACCOUNT_PATH);
      }
    }
  }

  customer.signOut();
  customer.flash({ tone: "success", message: "Wylogowano. Do zobaczenia!" });

  return redirect("/");
}
