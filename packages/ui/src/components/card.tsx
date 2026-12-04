import type { ComponentProps } from "react";

import { cx } from "../cx";

export type CardTone = "default" | "soft" | "warm" | "inverse";
export type CardElevation = "flat" | "raised" | "floating";
export type CardPadding = "none" | "md" | "lg";

const tones: Record<CardTone, string> = {
  default: "border border-line bg-surface text-ink",
  soft: "border border-line bg-sunk text-ink",
  warm: "border border-line bg-sunk text-ink",
  inverse: "bg-ink text-bg",
};

const elevations: Record<CardElevation, string> = {
  flat: "",
  raised: "shadow-pop",
  floating: "shadow-pop",
};

const paddings: Record<CardPadding, string> = {
  none: "",
  md: "p-5",
  lg: "p-7",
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
      className={cx(
        "rounded-md preset-zabawki:border-2 preset-zabawki:border-ink",
        tones[tone],
        elevations[elevation],
        paddings[padding],
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cx("heading text-h4", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cx("mt-1 text-sm text-ink-2 in-data-[tone=inverse]:text-line-strong", className)}
      {...props}
    />
  );
}

export const dialogClassName = "rounded-md border border-line bg-surface text-ink shadow-pop";
