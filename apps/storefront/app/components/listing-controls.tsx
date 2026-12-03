import { cx } from "@multitenant/ui";
import { Link, useLocation, useSearchParams } from "react-router";

import { type ListParams, listHref, paginationItems, sortOptions } from "~/catalogue/listing";

const pill =
  "inline-flex h-8 items-center rounded-full px-3.5 text-body-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function SortLinks({ current }: { current: ListParams["sort"] }) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  return (
    <nav aria-label="Sortowanie" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-1.5">
        {sortOptions.map((option) => {
          const active = option.value === current;

          return (
            <li key={option.value}>
              <Link
                to={listHref(pathname, searchParams, { sort: option.value })}
                aria-current={active ? "true" : undefined}
                preventScrollReset
                className={cx(
                  pill,
                  active
                    ? "bg-surface-inverse text-ink-inverse"
                    : "border border-hairline text-ink-secondary hover:bg-canvas-soft hover:text-ink",
                )}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export interface PaginationProps {
  current: number;
  last: number;
}

export function Pagination({ current, last }: PaginationProps) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  if (last <= 1) {
    return null;
  }

  const href = (page: number) => listHref(pathname, searchParams, { page });
  const edge = cx(pill, "border border-hairline text-ink hover:bg-canvas-soft");

  return (
    <nav aria-label="Strony wyników" className="flex flex-wrap items-center justify-center gap-1.5">
      {current > 1 && (
        <Link to={href(current - 1)} rel="prev" className={edge}>
          Poprzednia
        </Link>
      )}
      <ul className="flex flex-wrap items-center gap-1.5">
        {paginationItems(current, last).map((item) =>
          typeof item === "string" ? (
            <li key={item} aria-hidden="true" className="px-1 text-ink-mute">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                to={href(item)}
                aria-current={item === current ? "page" : undefined}
                aria-label={`Strona ${item}`}
                className={cx(
                  pill,
                  "min-w-8 justify-center tabular-nums",
                  item === current
                    ? "bg-surface-inverse text-ink-inverse"
                    : "text-ink-secondary hover:bg-canvas-soft hover:text-ink",
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>
      {current < last && (
        <Link to={href(current + 1)} rel="next" className={edge}>
          Następna
        </Link>
      )}
    </nav>
  );
}
