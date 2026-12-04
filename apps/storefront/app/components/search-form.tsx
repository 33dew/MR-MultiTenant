import { Button, cx, Input, Kbd, SearchIcon } from "@multitenant/ui";
import { useEffect, useId, useRef } from "react";
import { Form, useSearchParams } from "react-router";

import { SEARCH_MAX_LENGTH } from "~/catalogue/listing";

export const SEARCH_PATH = "/szukaj";

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))
  );
}

export function HeaderSearch({
  className,
  shortcut = false,
}: {
  className?: string;
  shortcut?: boolean;
}) {
  const [searchParams] = useSearchParams();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shortcut) {
      return;
    }

    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      event.preventDefault();
      input.current?.focus();
    }

    document.addEventListener("keydown", focusSearch);

    return () => document.removeEventListener("keydown", focusSearch);
  }, [shortcut]);

  return (
    <Form method="get" action={SEARCH_PATH} role="search" className={cx("relative", className)}>
      <label htmlFor={inputId} className="sr-only">
        Szukaj produktów
      </label>
      <Input
        ref={input}
        id={inputId}
        type="search"
        name="q"
        placeholder="Szukaj produktów…"
        defaultValue={searchParams.get("q") ?? ""}
        maxLength={SEARCH_MAX_LENGTH}
        aria-keyshortcuts={shortcut ? "/" : undefined}
        className={cx(
          "pl-10.5 border-line! bg-bg! preset-auto:bg-surface! preset-zabawki:h-12 preset-zabawki:rounded-full preset-zabawki:border-ink! preset-zabawki:bg-surface! preset-zabawki:pl-11",
          shortcut && "pr-10",
        )}
      />
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-2 preset-zabawki:left-4 preset-zabawki:text-ink" />
      {shortcut && (
        <Kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">/</Kbd>
      )}
    </Form>
  );
}

export function SearchForm({
  label,
  hideLabel = false,
  className,
}: {
  label: string;
  hideLabel?: boolean;
  className?: string;
}) {
  const [searchParams] = useSearchParams();
  const inputId = useId();

  return (
    <Form
      method="get"
      action={SEARCH_PATH}
      role="search"
      className={cx("flex flex-col gap-1.5", className)}
    >
      <label
        htmlFor={inputId}
        className={hideLabel ? "sr-only" : "text-[0.8125rem] font-semibold text-ink"}
      >
        {label}
      </label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          type="search"
          name="q"
          defaultValue={searchParams.get("q") ?? ""}
          maxLength={SEARCH_MAX_LENGTH}
        />
        <Button type="submit" variant="ink">
          Szukaj
        </Button>
      </div>
    </Form>
  );
}
