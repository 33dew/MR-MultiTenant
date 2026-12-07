import { NEWSLETTER_PATH } from "@multitenant/blocks";
import { Alert, Button } from "@multitenant/ui";
import type { ReactNode } from "react";
import { Form, Link, useNavigation } from "react-router";

import { NEWSLETTER_INVALID_LINK } from "~/newsletter/newsletter";

export type NewsletterTokenOutcome = { status: "done"; message: string } | { status: "invalid" };

export function NewsletterTokenPage({
  title,
  intro,
  consent = null,
  token,
  outcome,
  submitLabel,
  pendingLabel,
  action,
}: {
  title: string;
  intro: ReactNode;
  consent?: string | null;
  token: string | null;
  outcome: NewsletterTokenOutcome | undefined;
  submitLabel: string;
  pendingLabel: string;
  action: string;
}) {
  const navigation = useNavigation();
  const pending =
    navigation.state === "submitting" && navigation.formAction?.startsWith(action) === true;
  const invalid = token === null || outcome?.status === "invalid";

  return (
    <main className="shell flex flex-col gap-6 pt-6 pb-16 md:pt-10 md:pb-24">
      <h1 className="heading text-h2 md:text-h1">{title}</h1>
      {outcome?.status === "done" ? (
        <Alert tone="success" className="max-w-prose">
          {outcome.message}
        </Alert>
      ) : invalid ? (
        <div className="flex max-w-prose flex-col gap-4">
          <Alert tone="danger">{NEWSLETTER_INVALID_LINK}</Alert>
          <Link to={NEWSLETTER_PATH} className="link self-start">
            Zapisz się ponownie
          </Link>
        </div>
      ) : (
        <Form method="post" className="flex max-w-prose flex-col items-start gap-4">
          <p className="text-ink-2">{intro}</p>
          {consent !== null && (
            <blockquote className="border-l-4 border-line pl-4 text-ink">{consent}</blockquote>
          )}
          <input type="hidden" name="token" value={token} />
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? pendingLabel : submitLabel}
          </Button>
        </Form>
      )}
    </main>
  );
}
