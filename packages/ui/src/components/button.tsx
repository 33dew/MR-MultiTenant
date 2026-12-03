import type { ComponentProps } from "react";

import { cx } from "../cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-normal leading-none whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:bg-accent-hover active:bg-accent-press",
  secondary:
    "border border-accent-text bg-surface text-accent-text hover:bg-accent-soft active:bg-accent-soft",
  ghost: "text-ink hover:bg-canvas-soft active:bg-hairline",
  danger: "bg-danger text-ink-inverse hover:bg-danger-hover active:bg-danger-press",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-body-sm",
  md: "h-10 px-4 text-body-lg",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
} = {}): string {
  return cx(base, variants[variant], sizes[size]);
}

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cx(buttonClassName({ variant, size }), className)} {...props} />
  );
}
