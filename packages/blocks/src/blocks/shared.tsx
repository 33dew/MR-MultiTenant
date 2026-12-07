import { cx, UiLink } from "@multitenant/ui";
import type { ReactNode } from "react";

import { isSafeHref } from "../links";

export type PanelTone = "accent" | "dark" | "soft";

export const panelTones: Record<PanelTone, string> = {
  accent: "border-2 border-ink bg-accent text-on-accent preset-druk:border-0 preset-auto:border-0",
  dark: "bg-bg text-ink",
  soft: "border-2 border-dashed border-line-strong preset-zabawki:border-ink",
};

export function present(value: string | undefined): value is string {
  return value !== undefined && value.trim() !== "";
}

export function linkable(href: string | undefined, label: string | undefined): href is string {
  return isSafeHref(href) && present(label);
}

export function Section({
  id,
  labelledBy,
  className,
  children,
}: {
  id?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id === "" ? undefined : id}
      aria-labelledby={labelledBy}
      className={cx("mt-20 scroll-mt-6 md:mt-30", className)}
    >
      {children}
    </section>
  );
}

export function SectionHeading({
  id,
  title,
  linkLabel,
  linkHref,
  className,
}: {
  id: string;
  title: string;
  linkLabel?: string;
  linkHref?: string;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 md:mb-7",
        className,
      )}
    >
      <h2 id={id} className="heading text-h3 md:text-h2">
        {title}
      </h2>
      {linkable(linkHref, linkLabel) && (
        <UiLink href={linkHref} className="link text-sm text-ink">
          {linkLabel}
        </UiLink>
      )}
    </div>
  );
}

export function ButtonLink({
  href,
  label,
  className,
}: {
  href: string | undefined;
  label: string | undefined;
  className: string;
}) {
  if (!linkable(href, label)) {
    return null;
  }

  return (
    <UiLink href={href} className={className}>
      {label}
    </UiLink>
  );
}

export function paragraphs(text: string | undefined): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");
}
