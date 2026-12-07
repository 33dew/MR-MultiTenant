import {
  type NewsletterTokenOutcome,
  NewsletterTokenPage,
} from "~/components/newsletter-token-page";
import {
  NEWSLETTER_UNSUBSCRIBE_PATH,
  NEWSLETTER_UNSUBSCRIBED,
  newsletterToken,
} from "~/newsletter/newsletter";
import { unsubscribeNewsletter } from "~/newsletter/newsletter.server";
import { pageMeta } from "~/seo/meta";
import { storefrontOf } from "~/store/storefront.server";

import type { Route } from "./+types/newsletter-unsubscribe";

export function headers(): HeadersInit {
  return { "Referrer-Policy": "no-referrer" };
}

export function loader({ url }: Route.LoaderArgs) {
  return { token: newsletterToken(url.searchParams.get("token")) };
}

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta(matches[0].loaderData?.store, {
    title: "Wypisz się z newslettera",
    noindex: true,
  });
}

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<NewsletterTokenOutcome> {
  const token = newsletterToken((await request.formData()).get("token"));
  const unsubscribed =
    token !== null &&
    (await unsubscribeNewsletter(storefrontOf(context).api, token, request.signal));

  return unsubscribed
    ? { status: "done", message: NEWSLETTER_UNSUBSCRIBED }
    : { status: "invalid" };
}

export default function NewsletterUnsubscribe({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <NewsletterTokenPage
      title="Wypisz się z newslettera"
      intro="Po wypisaniu nie wyślemy Ci już żadnego newslettera. Zawsze możesz zapisać się ponownie."
      token={loaderData.token}
      outcome={actionData}
      submitLabel="Wypisz mnie"
      pendingLabel="Wypisywanie…"
      action={NEWSLETTER_UNSUBSCRIBE_PATH}
    />
  );
}
