import { buttonClassName } from "@multitenant/ui";
import { Link, useSearchParams } from "react-router";

import { pageHref } from "~/lib/list-params";

export interface AdminPaginationProps {
  current: number;
  last: number;
  total: number;
  from: number | null;
  to: number | null;
}

export function AdminPagination({ current, last, total, from, to }: AdminPaginationProps) {
  const [searchParams] = useSearchParams();

  return (
    <nav
      aria-label="Strony listy"
      className="flex flex-wrap items-center justify-between gap-4 text-body-sm text-ink-mute"
    >
      <p className="tabular-nums">
        {from === null || to === null ? "Brak wyników" : `${from}–${to} z ${total}`}
      </p>
      {last > 1 && (
        <div className="flex items-center gap-2">
          {current > 1 && (
            <Link
              to={pageHref(searchParams, current - 1)}
              rel="prev"
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              Poprzednia
            </Link>
          )}
          <span className="tabular-nums">
            Strona {current} z {last}
          </span>
          {current < last && (
            <Link
              to={pageHref(searchParams, current + 1)}
              rel="next"
              className={buttonClassName({ variant: "secondary", size: "sm" })}
            >
              Następna
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
