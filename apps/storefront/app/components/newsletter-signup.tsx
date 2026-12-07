import { NEWSLETTER_PATH, NewsletterFields } from "@multitenant/blocks";
import type { FormEvent } from "react";
import { useFetcher } from "react-router";

import { NEWSLETTER_INLINE_FIELD } from "~/newsletter/newsletter";
import type { action } from "~/routes/newsletter";

export function NewsletterSignup() {
  const fetcher = useFetcher<typeof action>();
  const result = fetcher.data;
  const pending = fetcher.state !== "idle";

  function submitInline(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set(NEWSLETTER_INLINE_FIELD, "1");
    fetcher.submit(form, { method: "post", action: NEWSLETTER_PATH });
  }

  return (
    <section aria-labelledby="footer-newsletter" className="flex flex-[2_1_320px] flex-col gap-3">
      <h2 id="footer-newsletter" className="eyebrow mb-1 text-ink-3">
        Newsletter
      </h2>
      {result?.ok === true ? (
        <p role="status" className="text-sm font-semibold">
          {result.message}
        </p>
      ) : (
        <form
          method="post"
          action={NEWSLETTER_PATH}
          onSubmit={submitInline}
          className="relative flex flex-col gap-3"
        >
          <NewsletterFields
            buttonLabel="Zapisz się"
            defaultEmail={result?.email}
            error={result?.error}
            pending={pending}
            noteClassName="text-ink-2"
          />
        </form>
      )}
    </section>
  );
}
