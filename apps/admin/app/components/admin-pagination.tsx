import { Pagination } from "@multitenant/ui";
import { useSearchParams } from "react-router";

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
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-2.5">
      <p className="text-xs text-ink-2 tabular-nums">
        {from === null || to === null ? "Brak wyników" : `${from}–${to} z ${total}`}
      </p>
      <Pagination
        current={current}
        last={last}
        href={(page) => pageHref(searchParams, page)}
        label="Strony listy"
        className="[&_[aria-current=page]]:text-bg"
      />
    </div>
  );
}
