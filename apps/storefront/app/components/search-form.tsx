import { Button, cx, Input } from "@multitenant/ui";
import { useId } from "react";
import { Form, useSearchParams } from "react-router";

import { SEARCH_MAX_LENGTH } from "~/catalogue/listing";

export function SearchForm({ className }: { className?: string }) {
  const [searchParams] = useSearchParams();
  const inputId = useId();

  return (
    <Form method="get" action="/szukaj" role="search" className={cx("flex gap-2", className)}>
      <label htmlFor={inputId} className="sr-only">
        Szukaj produktów
      </label>
      <Input
        id={inputId}
        type="search"
        name="q"
        placeholder="Szukaj produktów"
        defaultValue={searchParams.get("q") ?? ""}
        maxLength={SEARCH_MAX_LENGTH}
        className="h-9 rounded-full px-4"
      />
      <Button type="submit" variant="secondary" size="sm" className="h-9">
        Szukaj
      </Button>
    </Form>
  );
}
