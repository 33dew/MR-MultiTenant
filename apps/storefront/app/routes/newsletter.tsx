import { NEWSLETTER_PATH, NewsletterFields } from "@multitenant/blocks";
import { data, Form, redirect, useNavigation } from "react-router";

import {
  NEWSLETTER_REQUESTED,
  newsletterReturnPath,
  parseNewsletterSignup,
} from "~/newsletter/newsletter";
import { requestNewsletter } from "~/newsletter/newsletter.server";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/newsletter";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store, {
    title: "Newsletter",
    path: NEWSLETTER_PATH,
    noindex: true,
  });
}

export async function action({ request, context, url }: Route.ActionArgs) {
  const { api, flash } = storefrontOf(context);
  const signup = parseNewsletterSignup(await request.formData());

  if (!signup.ok) {
    return data({ ok: false as const, email: signup.email, error: signup.error }, { status: 422 });
  }

  const result = await requestNewsletter(api, signup.email, signup.honeypot, request.signal);

  if (!result.ok) {
    return data(
      { ok: false as const, email: signup.email, error: result.error },
      { status: result.status },
    );
  }

  if (signup.inline) {
    return { ok: true as const, message: NEWSLETTER_REQUESTED };
  }

  flash({ tone: "success", message: NEWSLETTER_REQUESTED });

  return redirect(newsletterReturnPath(request, url));
}

export default function Newsletter({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const pending = navigation.state === "submitting" && navigation.formAction === NEWSLETTER_PATH;
  const failure = actionData?.ok === false ? actionData : undefined;

  return (
    <main className="shell flex flex-col gap-8 pt-6 pb-16 md:pt-10 md:pb-24">
      <header className="flex max-w-prose flex-col gap-3 border-b border-ink pb-5 md:pb-6">
        <h1 className="heading text-h2 md:text-h1">Newsletter</h1>
        <p className="text-ink-2">
          Nowości, promocje i inspiracje prosto na Twoją skrzynkę. Zapis potwierdzasz linkiem z
          wiadomości, a wypisać się możesz jednym kliknięciem.
        </p>
      </header>
      <Form method="post" action={NEWSLETTER_PATH} className="flex max-w-prose flex-col gap-3">
        <NewsletterFields
          buttonLabel="Zapisz się"
          defaultEmail={failure?.email}
          error={failure?.error}
          pending={pending}
          noteClassName="text-ink-2"
        />
      </Form>
    </main>
  );
}
