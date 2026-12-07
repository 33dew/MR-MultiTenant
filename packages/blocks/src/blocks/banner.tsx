import { buttonClassName, cx } from "@multitenant/ui";
import { useId } from "react";

import { anchorId } from "../data";
import { blockMedia, imageAlt } from "../media";
import type { BannerProps, BlockData } from "../types";
import { BlockImage } from "./block-image";
import { ButtonLink, panelTones, paragraphs, present, Section } from "./shared";

export function Banner({ data, ...props }: BannerProps & { data: BlockData }) {
  const titleId = useId();
  const tone = props.tone ?? "soft";
  const media = blockMedia(data, props.imageId);

  if (!present(props.title)) {
    return null;
  }

  return (
    <Section id={anchorId(props.title)} labelledBy={titleId} className="shell">
      <div
        data-theme={tone === "dark" ? "dark" : undefined}
        className={cx(
          "flex flex-wrap items-center gap-x-10 gap-y-5 rounded-md p-6 sm:px-8 sm:py-7",
          panelTones[tone],
          data.preset === "druk" && tone !== "soft" && "rounded-none px-6 py-10 sm:px-12",
        )}
      >
        {media !== null && (
          <div className="aspect-square w-full max-w-40 shrink-0 overflow-hidden rounded-sm preset-auto:rounded-none sm:w-40">
            <BlockImage media={media} alt={imageAlt(props.imageAlt, media)} sizes="160px" />
          </div>
        )}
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
