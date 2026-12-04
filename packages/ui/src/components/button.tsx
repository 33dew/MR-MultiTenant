import type { ComponentProps } from "react";

import { cx } from "../cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "ink" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm border border-transparent font-semibold leading-none whitespace-nowrap no-underline transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 preset-zabawki:rounded-full";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-accent-hover preset-zabawki:border-2 preset-zabawki:border-ink",
  secondary:
    "border-line-strong bg-surface text-ink hover:border-ink preset-zabawki:border-2 preset-zabawki:border-ink",
  ghost: "text-ink hover:bg-sunk",
  ink: "bg-ink text-bg hover:bg-ink-2",
  danger: "bg-err text-on-err hover:brightness-90",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-[0.8125rem]",
  md: "h-11 gap-2 px-5 text-[0.9375rem]",
  lg: "h-13 gap-2 px-7 text-base",
};

const iconSizes: Record<ButtonSize, string> = {
  sm: "size-8 text-[0.8125rem]",
  md: "size-11 text-[0.9375rem]",
  lg: "size-13 text-base",
};

export interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: boolean;
}

export function buttonClassName({
  variant = "primary",
  size = "md",
  icon = false,
}: ButtonStyle = {}): string {
  return cx(base, variants[variant], icon ? iconSizes[size] : sizes[size]);
}

export interface ButtonProps extends ComponentProps<"button">, ButtonStyle {}

export function Button({ variant, size, icon, className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClassName({ variant, size, icon }), className)}
      {...props}
    />
  );
}
