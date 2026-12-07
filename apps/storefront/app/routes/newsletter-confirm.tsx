import {
  type NewsletterTokenOutcome,
  NewsletterTokenPage,
} from "~/components/newsletter-token-page";
import {
  NEWSLETTER_CONFIRM_PATH,
  NEWSLETTER_CONFIRMED,
  newsletterToken,
} from "~/newsletter/newsletter";
import { confirmNewsletter, newsletterConsentOf } from "~/newsletter/newsletter.server";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/newsletter-confirm";

export function headers(): HeadersInit {
  return { "Referrer-Policy": "no-referrer" };
}

export async function loader({ url, request, context }: Route.LoaderArgs) {
  const token = newsletterToken(url.searchParams.get("token"));
  const consent =
    token === null
      ? null
      : await newsletterConsentOf(storefrontOf(context).api, token, request.signal);

  return consent === null ? { token: null, consent: null } : { token, consent };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store, {
    title: "Potwierdź zapis do newslettera",
    noindex: true,
  });
}

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<NewsletterTokenOutcome> {
  const token = newsletterToken((await request.formData()).get("token"));
  const confirmed =
    token !== null && (await confirmNewsletter(storefrontOf(context).api, token, request.signal));

  return confirmed ? { status: "done", message: NEWSLETTER_CONFIRMED } : { status: "invalid" };
}

export default function NewsletterConfirm({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <NewsletterTokenPage
      title="Potwierdź zapis do newslettera"
      intro="Kliknij przycisk, żeby potwierdzić tę zgodę na newsletter sklepu:"
      consent={loaderData.consent}
      token={loaderData.token}
      outcome={actionData}
      submitLabel="Potwierdzam zapis"
      pendingLabel="Potwierdzanie…"
      action={NEWSLETTER_CONFIRM_PATH}
    />
  );
}
