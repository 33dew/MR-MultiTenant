import type { ComponentProps, ReactNode } from "react";

import { cx } from "../cx";
import { pageItems } from "../pagination";
import { UiLink } from "./link";

export interface NavItem {
  href: string;
  label: ReactNode;
  current?: boolean;
  count?: ReactNode;
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  label = "Okruszki",
  className,
}: {
  items: readonly Crumb[];
  label?: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0 text-[0.8125rem] text-ink-2">
        {items.map((item) => (
          <li
            key={item.href ?? item.label}
            className="before:mr-2 before:text-ink-3 before:content-['/'] first:before:hidden"
          >
            {item.href === undefined ? (
              <span aria-current="page">{item.label}</span>
            ) : (
              <UiLink href={item.href} className="link text-ink-2 hover:text-ink">
                {item.label}
              </UiLink>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Tabs({
  items,
  label,
  className,
}: {
  items: readonly NavItem[];
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cx("flex gap-6 border-b border-line", className)}>
      {items.map((item) => (
        <UiLink
          key={item.href}
          href={item.href}
          aria-current={item.current === true ? "page" : undefined}
          className="py-2.5 font-medium text-ink-2 no-underline hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_-2px_0_var(--ink)]"
        >
          {item.label}
        </UiLink>
      ))}
    </nav>
  );
}

export function SideNav({
  items,
  label,
  heading,
  className,
}: {
  items: readonly NavItem[];
  label: string;
  heading?: ReactNode;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cx("flex flex-col gap-0.5", className)}>
      {heading !== undefined && <p className="eyebrow mb-2 text-ink-3">{heading}</p>}
      {items.map((item) => (
        <UiLink
          key={item.href}
          href={item.href}
          aria-current={item.current === true ? "page" : undefined}
          className="flex items-center justify-between gap-3 rounded-xs border border-transparent px-2.5 py-2 text-ink no-underline hover:bg-sunk aria-[current=page]:border-line aria-[current=page]:bg-surface aria-[current=page]:font-semibold"
        >
          <span>{item.label}</span>
          {item.count !== undefined && (
            <span className="mono text-[0.6875rem] text-ink-3">{item.count}</span>
          )}
        </UiLink>
      ))}
    </nav>
  );
}

export function Segmented({
  items,
  label,
  className,
}: {
  items: readonly NavItem[];
  label: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cx("inline-flex overflow-hidden rounded-xs border border-line-strong", className)}
    >
      {items.map((item) => (
        <UiLink
          key={item.href}
          href={item.href}
          aria-current={item.current === true ? "page" : undefined}
          className="inline-flex h-7 items-center px-2.5 text-xs font-medium text-ink-2 no-underline not-first:border-l not-first:border-line-strong hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg"
        >
          {item.label}
        </UiLink>
      ))}
    </nav>
  );
}

const pagerItem =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xs px-2 text-sm text-ink tabular-nums no-underline admin:h-8 admin:min-w-8 admin:text-[0.8125rem]";

export interface PaginationProps extends Omit<ComponentProps<"nav">, "children"> {
  current: number;
  last: number;
  href: (page: number) => string;
  label?: string;
  compact?: boolean;
}

export function Pagination({
  current,
  last,
  href,
  label = "Strony",
  compact = false,
  className,
  ...props
}: PaginationProps) {
  if (last <= 1) {
    return null;
  }

  const previous = current > 1 && (
    <UiLink href={href(current - 1)} rel="prev" className={cx(pagerItem, "px-3 hover:bg-sunk")}>
      ‹ {compact ? "Poprz." : "Poprzednia"}
    </UiLink>
  );
  const next = current < last && (
    <UiLink href={href(current + 1)} rel="next" className={cx(pagerItem, "px-3 hover:bg-sunk")}>
      {compact ? "Nast." : "Następna"} ›
    </UiLink>
  );

  if (compact) {
    return (
      <nav
        aria-label={label}
        className={cx("flex items-center justify-between gap-1", className)}
        {...props}
      >
        {previous || <span />}
        <span className="text-sm text-ink-2 tabular-nums">
          {current} / {last}
        </span>
        {next || <span />}
      </nav>
    );
  }

  return (
    <nav
      aria-label={label}
      className={cx("flex flex-wrap items-center gap-1", className)}
      {...props}
    >
      {previous}
      {pageItems(current, last).map((item) =>
        typeof item === "string" ? (
          <span key={item} aria-hidden="true" className={cx(pagerItem, "text-ink-3")}>
            …
          </span>
        ) : item === current ? (
          <span
            key={item}
            aria-current="page"
            className={cx(pagerItem, "bg-ink font-semibold text-bg")}
          >
            <span className="sr-only">Strona </span>
            {item}
          </span>
        ) : (
          <UiLink
            key={item}
            href={href(item)}
            aria-label={`Strona ${item}`}
            className={cx(pagerItem, "hover:bg-sunk")}
          >
            {item}
          </UiLink>
        ),
      )}
      {next}
    </nav>
  );
}
