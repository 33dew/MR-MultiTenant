import { cx } from "@multitenant/ui";
import { useId } from "react";

import type { BlockData, MadeToOrderProps } from "../types";
import { paragraphs, present, Section } from "./shared";

export const MADE_TO_ORDER_ANCHOR = "na-zamowienie";

export function MadeToOrder({ data, ...props }: MadeToOrderProps & { data: BlockData }) {
  const titleId = useId();
  const steps = (props.steps ?? []).filter((step) => present(step.title));
  const [lead, ...rest] = paragraphs(props.text);

  if (!present(props.title)) {
    return null;
  }

  return (
    <Section
      id={MADE_TO_ORDER_ANCHOR}
      labelledBy={titleId}
      className={cx(
        data.preset === "zabawki"
          ? "shell"
          : "border-y border-line bg-sunk preset-auto:border-y-2 preset-auto:border-ink",
      )}
    >
      <div
        className={cx(
          "flex flex-wrap gap-x-16 gap-y-12",
          data.preset === "zabawki"
            ? "rounded-lg border-2 border-ink bg-surface p-6 sm:p-12"
            : "shell py-14 md:py-20",
        )}
      >
        <div className="flex flex-[1_1_340px] flex-col gap-5">
          {present(props.eyebrow) && <p className="eyebrow text-ink-2">{props.eyebrow}</p>}
          <h2 id={titleId} className="heading text-h2 md:text-h1">
            {props.title}
          </h2>
          {lead !== undefined && <p className="text-ink-2">{lead}</p>}
          {rest.map((paragraph) => (
            <p key={paragraph} className="text-sm text-ink-2">
              {paragraph}
            </p>
          ))}
        </div>
        {steps.length > 0 && (
          <ol className="m-0 grid flex-[2_1_640px] list-none grid-cols-1 border-t-2 border-ink p-0 sm:grid-cols-[repeat(auto-fit,minmax(11.25rem,1fr))]">
            {steps.map((step) => (
              <li
                key={`${step.label}-${step.title}`}
                className="flex flex-col gap-2.5 border-line-strong py-5 not-first:border-t sm:px-5 sm:pt-5 sm:pb-0 sm:first:pl-0 sm:last:pr-0 sm:not-first:border-t-0 sm:not-first:border-l"
              >
                {present(step.label) && (
                  <span className="mono font-semibold text-accent-text">{step.label}</span>
                )}
                <strong className="heading text-h4">{step.title}</strong>
                {present(step.text) && <span className="text-sm text-ink-2">{step.text}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Section>
  );
}
