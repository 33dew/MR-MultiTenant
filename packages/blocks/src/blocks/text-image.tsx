import { cx, ProductImage } from "@multitenant/ui";
import { useId } from "react";

import { anchorId } from "../data";
import { blockMedia, imageAlt } from "../media";
import type { BlockData, TextImageProps } from "../types";
import { BlockImage } from "./block-image";
import { paragraphs, present, Section } from "./shared";

export function TextImage({ data, ...props }: TextImageProps & { data: BlockData }) {
  const titleId = useId();
  const items = (props.items ?? []).filter((item) => present(item.title));
  const media = blockMedia(data, props.imageId);
  const frame = cx(
    "aspect-[2/1] max-h-80 overflow-hidden rounded-xs",
    data.preset === "zabawki" && "rounded-md border-2 border-ink",
  );

  if (!present(props.title)) {
    return null;
  }

  return (
    <Section id={anchorId(props.title)} labelledBy={titleId} className="shell">
      <div
        className={cx(
          "flex flex-wrap gap-x-16 gap-y-8",
          props.imageSide === "left" && "flex-row-reverse",
        )}
      >
        <div className="flex flex-[1_1_320px] flex-col gap-3.5">
          {present(props.eyebrow) && <p className="eyebrow text-ink-2">{props.eyebrow}</p>}
          <h2 id={titleId} className="heading text-h3 md:text-h2">
            {props.title}
          </h2>
          {paragraphs(props.text).map((paragraph) => (
            <p key={paragraph} className="text-ink-2">
              {paragraph}
            </p>
          ))}
        </div>
        <div className="flex flex-[2_1_560px] flex-col gap-8">
          {items.length > 0 && (
            <ol className="m-0 flex list-none flex-col border-b border-line p-0">
              {items.map((item) => (
                <li
                  key={`${item.label}-${item.title}`}
                  className="grid grid-cols-[3.5rem_1fr] items-baseline gap-4 border-t border-line py-4.5"
                >
                  <span className="mono font-semibold text-accent-text">{item.label}</span>
                  <span>
                    <strong>{item.title}</strong>
                    {present(item.text) && <span className="text-ink-2"> — {item.text}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {media !== null && (
            <div className={frame}>
              <BlockImage
                media={media}
                alt={imageAlt(props.imageAlt, media)}
                sizes="(min-width: 1440px) 860px, (min-width: 1040px) 60vw, 100vw"
              />
            </div>
          )}
          {media === null && present(props.imageAlt) && (
            <div role="img" aria-label={props.imageAlt} className="aspect-[2/1] max-h-80">
              <ProductImage
                tint={2}
                className={cx(
                  "size-full",
                  data.preset === "zabawki" && "rounded-md border-2 border-ink",
                )}
              />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
