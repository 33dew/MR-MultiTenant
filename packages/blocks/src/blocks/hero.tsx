import { ArrowRightIcon, buttonClassName, cx, ProductImage, UiLink } from "@multitenant/ui";
import { useId } from "react";

import { blockMedia, imageAlt } from "../media";
import type { BlockData, HeroProps } from "../types";
import { BlockImage } from "./block-image";
import { ButtonLink, linkable, present } from "./shared";

const heroSizes = "(min-width: 1440px) 560px, (min-width: 1040px) 40vw, 100vw";

function HeroImage({
  props,
  data,
  className,
}: {
  props: HeroProps;
  data: BlockData;
  className: string;
}) {
  const media = blockMedia(data, props.imageId);

  if (media !== null) {
    return (
      <div className={className}>
        <BlockImage media={media} alt={imageAlt(props.imageAlt, media)} sizes={heroSizes} priority />
      </div>
    );
  }

  if (!present(props.imageAlt)) {
    return null;
  }

  return (
    <div role="img" aria-label={props.imageAlt} className={className}>
      <ProductImage tint={1} className="size-full rounded-none" />
    </div>
  );
}

export function Hero({ data, ...props }: HeroProps & { data: BlockData }) {
  const titleId = useId();
  const dark = props.tone === "dark";

  if (data.preset === "zabawki") {
    return (
      <section
        aria-labelledby={titleId}
        className="shell flex flex-wrap items-stretch gap-6 pt-8 md:pt-12"
      >
        <div className="flex flex-[6_1_560px] flex-col justify-between gap-10 rounded-lg border-2 border-ink bg-accent p-6 text-on-accent sm:p-12">
          <div className="flex flex-col gap-5">
            {present(props.eyebrow) && <p className="eyebrow">{props.eyebrow}</p>}
            <h1
              id={titleId}
              className="heading text-[2.75rem] leading-[0.95] sm:text-h1 lg:text-[5rem]"
            >
              {props.title}
            </h1>
            {present(props.lead) && <p className="max-w-140 text-lg">{props.lead}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink
              href={props.secondaryHref}
              label={props.secondaryLabel}
              className={buttonClassName({ variant: "ink", size: "lg" })}
            />
            <ButtonLink
              href={props.primaryHref}
              label={props.primaryLabel}
              className={cx(
                buttonClassName({ variant: "ghost", size: "lg" }),
                "border-2 border-on-accent! text-on-accent hover:bg-transparent hover:underline",
              )}
            />
          </div>
        </div>
        <HeroImage
          props={props}
          data={data}
          className="min-h-75 flex-[5_1_420px] overflow-hidden rounded-lg border-2 border-ink"
        />
      </section>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      data-theme={dark ? "dark" : undefined}
      className={cx(dark && "bg-bg text-ink")}
    >
      <div
        className={cx(
          "shell flex flex-wrap gap-x-16 gap-y-12",
          dark ? "items-end pt-12 pb-16 md:pt-18 md:pb-20" : "pt-10 md:pt-18",
        )}
      >
        <div className="flex flex-[7_1_560px] flex-col gap-6 md:gap-7">
          {present(props.eyebrow) && <p className="eyebrow text-ink-2">{props.eyebrow}</p>}
          <h1
            id={titleId}
            className={cx(
              "heading text-[2.75rem] leading-[0.98] sm:text-h1",
              data.preset === "auto"
                ? "lg:text-[4rem] lg:leading-[1.02]"
                : "lg:text-d1 xl:text-[5.75rem] xl:leading-[0.96]",
            )}
          >
            {props.title}
          </h1>
          {present(props.lead) && (
            <p className="max-w-140 text-ink-2 sm:text-lg">{props.lead}</p>
          )}
          <div className="flex flex-wrap gap-3">
            {linkable(props.primaryHref, props.primaryLabel) && (
              <UiLink
                href={props.primaryHref}
                className={cx(buttonClassName({ size: "lg" }), "max-sm:w-full")}
              >
                {props.primaryLabel}
                <ArrowRightIcon size={16} />
              </UiLink>
            )}
            <ButtonLink
              href={props.secondaryHref}
              label={props.secondaryLabel}
              className={cx(buttonClassName({ variant: "secondary", size: "lg" }), "max-sm:w-full")}
            />
          </div>
        </div>
        <HeroImage
          props={props}
          data={data}
          className="aspect-4/3 flex-[5_1_420px] overflow-hidden rounded-xs preset-auto:rounded-none"
        />
      </div>
    </section>
  );
}
