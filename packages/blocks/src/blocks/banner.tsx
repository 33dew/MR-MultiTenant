import { buttonClassName, cx } from "@multitenant/ui";
import { useId } from "react";

import { anchorId } from "../data";
import type { BannerProps, BlockData } from "../types";
import { ButtonLink, paragraphs, present, Section } from "./shared";

const tones: Record<BannerProps["tone"], string> = {
  accent: "border-2 border-ink bg-accent text-on-accent preset-druk:border-0 preset-auto:border-0",
  dark: "bg-bg text-ink",
  soft: "border-2 border-dashed border-line-strong preset-zabawki:border-ink",
};

export function Banner({ data, ...props }: BannerProps & { data: BlockData }) {
  const titleId = useId();
  const tone = props.tone ?? "soft";

  if (!present(props.title)) {
    return null;
  }

  return (
    <Section id={anchorId(props.title)} labelledBy={titleId} className="shell">
      <div
        data-theme={tone === "dark" ? "dark" : undefined}
        className={cx(
          "flex flex-wrap items-center gap-x-10 gap-y-5 rounded-md p-6 sm:px-8 sm:py-7",
          tones[tone],
          data.preset === "druk" && tone !== "soft" && "rounded-none px-6 py-10 sm:px-12",
        )}
      >
        <div className="flex flex-[1_1_260px] flex-col gap-2">
          {present(props.eyebrow) && (
            <p className={cx("eyebrow", tone === "soft" && "text-ink-2")}>{props.eyebrow}</p>
          )}
          <h2 id={titleId} className="heading text-h3 md:text-h2">
            {props.title}
          </h2>
        </div>
        {paragraphs(props.text).length > 0 && (
          <div
            className={cx(
              "flex flex-[3_1_420px] flex-col gap-2",
              tone === "soft" ? "text-ink-2" : "opacity-90",
            )}
          >
            {paragraphs(props.text).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}
        <ButtonLink
          href={props.ctaHref}
          label={props.ctaLabel}
          className={buttonClassName({
            variant: tone === "accent" ? "ink" : tone === "dark" ? "primary" : "secondary",
            size: "lg",
          })}
        />
      </div>
    </Section>
  );
}
