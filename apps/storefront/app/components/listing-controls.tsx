import { Button, Pagination, Select } from "@multitenant/ui";
import { useId } from "react";
import { Form, useLocation, useSearchParams, useSubmit } from "react-router";

import { type ListParams, listHref, PRODUCTS_PER_PAGE, sortOptions } from "~/catalogue/listing";

const LIST_KEYS = new Set(["sort", "strona"]);

export function SortForm({ current }: { current: ListParams["sort"] }) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const submit = useSubmit();
  const selectId = useId();
  const kept = [...searchParams].filter(([key]) => !LIST_KEYS.has(key));

  return (
    <Form
      method="get"
      action={pathname}
      preventScrollReset
      className="flex items-end gap-2"
      onChange={(event) => submit(event.currentTarget, { preventScrollReset: true })}
    >
      {kept.map(([key, value]) => (
        <input key={`${key}=${value}`} type="hidden" name={key} value={value} />
      ))}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={selectId} className="text-sm font-semibold text-ink max-sm:sr-only">
          Sortuj
        </label>
        <Select
          id={selectId}
          name="sort"
          defaultValue={current}
          key={current}
          wrapperClassName="w-48 sm:w-60"
          className="max-sm:h-10 max-sm:text-sm"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" variant="secondary" className="max-sm:h-10 max-sm:px-3.5">
        Pokaż
      </Button>
    </Form>
  );
}

export function listingRange(page: number, shown: number, total: number): string {
  if (shown === 0) {
    return `0 z ${total}`;
  }

  const first = (page - 1) * PRODUCTS_PER_PAGE + 1;

  return `${first}–${first + shown - 1} z ${total}`;
}

export function ListingPagination({ page, last }: { page: number; last: number }) {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const href = (target: number) => listHref(pathname, searchParams, { page: target });

  return (
    <>
      <Pagination current={page} last={last} href={href} className="max-sm:hidden" />
      <Pagination current={page} last={last} href={href} compact className="w-full sm:hidden" />
    </>
  );
}

export function ListingFooter({
  page,
  last,
  shown,
  total,
}: {
  page: number;
  last: number;
  shown: number;
  total: number;
}) {
  if (last <= 1) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
      <span className="text-sm text-ink-2 tabular-nums max-sm:hidden">
        Strona {page} z {last} · produkty {listingRange(page, shown, total)}
      </span>
      <ListingPagination page={page} last={last} />
    </div>
  );
}
