import { cx } from "@multitenant/ui";
import { useId } from "react";

import { anchorId } from "../data";
import { NEWSLETTER_PATH, NewsletterFields } from "../newsletter";
import type { BlockData, NewsletterProps } from "../types";
import { panelTones, paragraphs, present, Section } from "./shared";

export function Newsletter({ data, ...props }: NewsletterProps & { data: BlockData }) {
  const titleId = useId();
  const tone = props.tone ?? "soft";
  const title = present(props.title) ? props.title : "Newsletter";

  return (
    <Section id={anchorId(title)} labelledBy={titleId} className="shell">
      <div
        data-theme={tone === "dark" ? "dark" : undefined}
        className={cx(
          "relative grid gap-x-10 gap-y-5 rounded-md p-6 sm:px-8 sm:py-7 md:grid-cols-2 md:items-center",
          panelTones[tone],
          data.preset === "druk" && tone !== "soft" && "rounded-none px-6 py-10 sm:px-12",
        )}
      >
        <div className="flex flex-col gap-2">
          {present(props.eyebrow) && (
            <p className={cx("eyebrow", tone === "soft" && "text-ink-2")}>{props.eyebrow}</p>
          )}
          <h2 id={titleId} className="heading text-h3 md:text-h2">
            {title}
          </h2>
          {paragraphs(props.text).map((paragraph) => (
            <p key={paragraph} className={tone === "soft" ? "text-ink-2" : "opacity-90"}>
              {paragraph}
            </p>
          ))}
        </div>
        <form method="post" action={NEWSLETTER_PATH} className="flex flex-col gap-3">
          <NewsletterFields
            buttonLabel={present(props.buttonLabel) ? props.buttonLabel : "Zapisz się"}
            buttonVariant={tone === "accent" ? "ink" : "primary"}
            noteClassName={tone === "soft" ? "text-ink-2" : "opacity-90"}
          />
        </form>
      </div>
    </Section>
  );
}
