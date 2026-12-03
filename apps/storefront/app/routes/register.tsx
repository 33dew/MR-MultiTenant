import { isApiError, unwrap } from "@multitenant/api-client";
import { requestedNextPath, safeNextPath } from "@multitenant/session";
import { TextField } from "@multitenant/ui";
import { data, Link, redirect } from "react-router";

import { MIN_PASSWORD_LENGTH, parseRegistration, registrationFailure } from "~/account/auth-forms";
import { LOGIN_PATH, nextPathOptions, REGISTER_PATH, withNext } from "~/account/paths";
import { claimNotice } from "~/cart/cart";
import { claimCartAfterSignIn } from "~/cart/cart-session.server";
import { pageMeta } from "~/catalogue/meta";
import { AuthCard } from "~/components/auth-card";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/register";

export function loader({ context, url }: Route.LoaderArgs) {
  const next = url.searchParams.get("next");

  if (storefrontOf(context).signedIn) {
    throw redirect(safeNextPath(next, nextPathOptions));
  }

  return { next };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store.name, { title: "Załóż konto", noindex: true });
}

export async function action({ request, context, url }: Route.ActionArgs) {
  const customer = storefrontOf(context);
  const form = await request.formData();

  if (customer.signedIn) {
    throw redirect(requestedNextPath(form, url, nextPathOptions));
  }
  const parsed = parseRegistration(form);

  if (!parsed.ok) {
    return data(parsed.failure, { status: 422 });
  }

  const { password, ...values } = parsed.payload;

  try {
    const { data: issued } = await unwrap(
      customer.api.POST("/v1/auth/register", {
        body: { ...values, password, password_confirmation: password },
        signal: request.signal,
      }),
    );

    const claimed = await claimCartAfterSignIn(customer.cart, customer.signIn(issued.token));

    customer.flash({
      tone: "success",
      message: `Witaj, ${issued.customer.first_name}! Twoje konto jest gotowe.${claimNotice(claimed)}`,
    });

    return redirect(requestedNextPath(form, url, nextPathOptions));
  } catch (error) {
    const failure = registrationFailure(error, values);

    if (failure === null) {
      throw error;
    }

    return data(failure, { status: isApiError(error, 429) ? 429 : 422 });
  }
}

export default function Register({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <AuthCard
      title="Załóż konto"
      description="Jedno konto działa we wszystkich naszych sklepach."
      action={withNext(REGISTER_PATH, loaderData.next)}
      next={loaderData.next}
      failure={actionData?.message}
      submitLabel="Załóż konto"
      pendingLabel="Zakładanie konta…"
      footer={
        <>
          Masz już konto?{" "}
          <Link
            to={withNext(LOGIN_PATH, loaderData.next)}
            className="text-accent-text underline-offset-4 hover:underline"
          >
            Zaloguj się
          </Link>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Imię"
          name="first_name"
          autoComplete="given-name"
          required
          defaultValue={actionData?.values.first_name}
          error={actionData?.errors.first_name}
        />
        <TextField
          label="Nazwisko"
          name="last_name"
          autoComplete="family-name"
          required
          defaultValue={actionData?.values.last_name}
          error={actionData?.errors.last_name}
        />
      </div>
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
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD_LENGTH}
        hint="Co najmniej 10 znaków, w tym małe i wielkie litery oraz cyfry."
        error={actionData?.errors.password}
      />
    </AuthCard>
  );
}
