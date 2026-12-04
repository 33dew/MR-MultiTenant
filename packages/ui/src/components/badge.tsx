import type { ComponentProps } from "react";

import { cx } from "../cx";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
export type BadgeMark = "dot" | "hollow" | "half" | "square" | "none";

const tones: Record<BadgeTone, string> = {
  neutral: "text-ink-2",
  accent: "text-accent-text",
  success: "text-ok",
  warning: "text-warn",
  danger: "text-err",
  info: "text-info",
};

const marks: Record<BadgeMark, string> = {
  dot: "before:bg-current",
  hollow: "before:bg-transparent before:shadow-[inset_0_0_0_1.5px_currentColor]",
  half: "before:bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] before:shadow-[inset_0_0_0_1.5px_currentColor]",
  square: "before:rounded-[1px] before:bg-current",
  none: "before:hidden",
};

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone;
  mark?: BadgeMark;
}

export function Badge({ tone = "neutral", mark = "dot", className, ...props }: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex h-5.5 items-center gap-1.5 rounded-xs bg-[color-mix(in_oklch,currentColor_11%,transparent)] px-2 text-xs leading-none font-semibold whitespace-nowrap before:size-[7px] before:shrink-0 before:rounded-full before:content-['']",
        tones[tone],
        marks[mark],
        className,
      )}
      {...props}
    />
  );
}
