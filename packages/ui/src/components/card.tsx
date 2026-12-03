import type { ComponentProps } from "react";

import { cx } from "../cx";

export type CardTone = "default" | "soft" | "warm" | "inverse";
export type CardElevation = "flat" | "raised" | "floating";
export type CardPadding = "md" | "lg";

const tones: Record<CardTone, string> = {
  default: "border border-hairline bg-surface text-ink",
  soft: "border border-hairline bg-canvas-soft text-ink",
  warm: "bg-canvas-warm text-ink",
  inverse: "bg-surface-inverse text-ink-inverse",
};

const elevations: Record<CardElevation, string> = {
  flat: "",
  raised: "shadow-raised",
  floating: "shadow-floating",
};

const paddings: Record<CardPadding, string> = {
  md: "p-6",
  lg: "p-8",
};

export interface CardProps extends ComponentProps<"div"> {
  tone?: CardTone;
  elevation?: CardElevation;
  padding?: CardPadding;
}

export function Card({
  tone = "default",
  elevation = "flat",
  padding = "md",
  className,
  ...props
}: CardProps) {
  return (
    <div
      data-tone={tone}
      className={cx("rounded-lg", tones[tone], elevations[elevation], paddings[padding], className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cx("text-heading-lg", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cx(
        "mt-1 text-body-sm text-ink-mute in-data-[tone=inverse]:text-ink-inverse-mute",
        className,
      )}
      {...props}
    />
  );
}
