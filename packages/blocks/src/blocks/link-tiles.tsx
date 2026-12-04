import { cx, UiLink } from "@multitenant/ui";
import { useId } from "react";

import { anchorId } from "../data";
import type { BlockData, LinkTilesProps } from "../types";
import { Section, SectionHeading, linkable, present } from "./shared";

const playfulTones = [
  "bg-surface text-ink",
  "bg-accent text-on-accent",
  "bg-surface text-ink",
  "bg-ink text-bg",
];

export function LinkTiles({ data, title, items }: LinkTilesProps & { data: BlockData }) {
  const headingId = useId();
  const visible = (items ?? []).filter((item) => linkable(item.href, item.label));

  if (visible.length === 0) {
    return null;
  }

  const playful = data.preset === "zabawki";

  return (
    <Section
      id={anchorId(title ?? "")}
      labelledBy={present(title) ? headingId : undefined}
      className="shell"
    >
      {present(title) && <SectionHeading id={headingId} title={title} />}
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] sm:gap-4">
        {visible.map((item, index) => (
          <li key={item.href} className="flex">
            <UiLink
              href={item.href}
              className={cx(
                "group flex flex-1 flex-col gap-2 p-5 no-underline sm:p-6",
                playful
                  ? cx("rounded-md border-2 border-ink", playfulTones[index % playfulTones.length])
                  : "rounded-sm border border-line bg-surface text-ink hover:border-ink",
              )}
            >
              <span
                className={cx(
                  "heading",
                  playful ? "text-[3.5rem] leading-[0.9] sm:text-[6rem]" : "text-h3",
                )}
              >
                {item.label}
              </span>
              {present(item.text) && (
                <span className={cx("text-sm", playful ? "opacity-85" : "text-ink-2")}>
                  {item.text}
                </span>
              )}
            </UiLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
