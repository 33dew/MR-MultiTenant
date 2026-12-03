import { isApiError, unwrap } from "@multitenant/api-client";
import { requestedNextPath, safeNextPath } from "@multitenant/session";
import { TextField } from "@multitenant/ui";
import { data, Link, redirect } from "react-router";

import { loginFailure, parseLogin } from "~/account/auth-forms";
import { LOGIN_PATH, nextPathOptions, REGISTER_PATH, withNext } from "~/account/paths";
import { claimNotice } from "~/cart/cart";
import { claimCartAfterSignIn } from "~/cart/cart-session.server";
import { pageMeta } from "~/catalogue/meta";
import { AuthCard } from "~/components/auth-card";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/login";

export function loader({ context, url }: Route.LoaderArgs) {
  const next = url.searchParams.get("next");

  if (storefrontOf(context).signedIn) {
    throw redirect(safeNextPath(next, nextPathOptions));
  }

  return { next };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Logowanie", noindex: true });
}

export async function action({ request, context, url }: Route.ActionArgs) {
  const customer = storefrontOf(context);
  const form = await request.formData();

  if (customer.signedIn) {
    throw redirect(requestedNextPath(form, url, nextPathOptions));
  }
  const parsed = parseLogin(form);

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  try {
    const { data: issued } = await unwrap(
      customer.api.POST("/v1/auth/login", { body: parsed.payload, signal: request.signal }),
    );

    const claimed = await claimCartAfterSignIn(customer.cart, customer.signIn(issued.token));

    customer.flash({
      tone: "success",
      message: `Witaj ponownie, ${issued.customer.first_name}!${claimNotice(claimed)}`,
    });

    return redirect(requestedNextPath(form, url, nextPathOptions));
  } catch (error) {
    const failure = loginFailure(error, { email: parsed.payload.email });

    if (failure === null) {
      throw error;
    }

    return data(failure, { status: isApiError(error, 429) ? 429 : 422 });
  }
}

export default function Login({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <AuthCard
      title="Zaloguj się"
      description="Jedno konto działa we wszystkich naszych sklepach."
      action={withNext(LOGIN_PATH, loaderData.next)}
      next={loaderData.next}
      failure={actionData?.message}
      submitLabel="Zaloguj się"
      pendingLabel="Logowanie…"
      footer={
        <>
          Nie masz konta?{" "}
          <Link
            to={withNext(REGISTER_PATH, loaderData.next)}
            className="text-accent-text underline-offset-4 hover:underline"
          >
            Załóż konto
          </Link>
        </>
      }
    >
      <TextField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={actionData?.values.email}
        error={actionData?.errors.email}
      />
      <TextField
        label="Hasło"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={actionData?.errors.password}
      />
    </AuthCard>
  );
}
