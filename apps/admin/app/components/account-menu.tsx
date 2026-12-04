import { Button, ChevronDownIcon, cx, dialogClassName } from "@multitenant/ui";
import { useRef } from "react";
import { Form, useLocation } from "react-router";

import { type ColorScheme, colorSchemeLabels, colorSchemes } from "~/lib/color-scheme";
import { initials } from "~/lib/format";
import { useDismiss } from "~/lib/use-dismiss";

export interface AccountMenuProps {
  user: { name: string; email: string };
  colorScheme: ColorScheme;
}

export function AccountMenu({ user, colorScheme }: AccountMenuProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const location = useLocation();
  const displayName = user.name === "" ? user.email : user.name;

  useDismiss(menu);

  return (
    <details ref={menu} className="group relative">
      <summary
        aria-label={`Konto: ${displayName}`}
        className="flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-sm px-1.5 hover:bg-sunk [&::-webkit-details-marker]:hidden"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-6 items-center justify-center rounded-full bg-ink text-[0.6875rem] font-bold text-bg"
        >
          {initials(user.name, user.email)}
        </span>
        <ChevronDownIcon size={14} className="transition-transform group-open:rotate-180" />
      </summary>
      <div
        className={cx(
          dialogClassName,
          "absolute top-[calc(100%+6px)] right-0 z-30 flex w-64 flex-col gap-3 p-3",
        )}
      >
        <div className="flex min-w-0 flex-col">
          <strong className="truncate">{displayName}</strong>
          <span className="truncate text-xs text-ink-3">{user.email}</span>
        </div>
        <Form
          method="post"
          action="/color-scheme"
          className="flex flex-col gap-1.5 border-t border-line pt-3"
        >
          <input
            type="hidden"
            name="redirect_to"
            value={`${location.pathname}${location.search}`}
          />
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-xs font-semibold">Wygląd</legend>
            <div className="inline-flex overflow-hidden rounded-xs border border-line-strong">
              {colorSchemes.map((scheme) => (
                <button
                  key={scheme}
                  type="submit"
                  name="scheme"
                  value={scheme}
                  aria-pressed={scheme === colorScheme}
                  className="h-7 flex-1 cursor-pointer px-2 text-xs font-medium text-ink-2 not-first:border-l not-first:border-line-strong hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg"
                >
                  {colorSchemeLabels[scheme]}
                </button>
              ))}
            </div>
          </fieldset>
        </Form>
        <Form method="post" action="/logout" className="border-t border-line pt-3">
          <Button type="submit" variant="secondary" size="sm" className="w-full">
            Wyloguj
          </Button>
        </Form>
      </div>
    </details>
  );
}
