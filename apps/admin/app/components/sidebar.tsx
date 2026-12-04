import { cx } from "@multitenant/ui";
import { Form, Link, NavLink, useLocation } from "react-router";

import type { LayoutStore } from "~/lib/admin-data";
import { type NavigationCounter, navigation } from "~/navigation";

import { LogoMark } from "./admin-icons";
import { StoreDot } from "./store-dot";

export interface SidebarProps {
  stores: readonly LayoutStore[];
  storeId: number | null;
  counters: Partial<Record<NavigationCounter, number>>;
}

const itemClassName =
  "flex h-8 shrink-0 items-center gap-2.5 rounded-xs px-2.5 font-medium whitespace-nowrap text-ink-2 no-underline hover:bg-surface hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_0_0_1px_var(--line)] lg:hover:bg-sunk lg:aria-[current=page]:bg-surface";

export function Sidebar({ stores, storeId, counters }: SidebarProps) {
  const location = useLocation();

  return (
    <aside className="flex flex-col gap-3 border-b border-line bg-sunk px-3 py-3 lg:sticky lg:top-0 lg:h-dvh lg:gap-5 lg:border-b-0 lg:py-3.5">
      <Link
        to="/"
        className="flex items-center gap-2.5 self-start rounded-xs px-1.5 py-1 no-underline"
      >
        <LogoMark />
        <span className="flex flex-col leading-[1.15]">
          <strong className="text-sm">MultiTenant</strong>
          <span className="mono text-[0.6875rem] text-ink-3">panel</span>
        </span>
      </Link>

      <nav aria-label="Sekcje panelu" className="-mx-3 overflow-x-auto px-3 lg:mx-0 lg:px-0">
        <ul className="flex gap-px lg:flex-col">
          {navigation.map(({ to, label, icon: Icon, counter }) => {
            const count = counter === undefined ? undefined : counters[counter];

            return (
              <li key={to}>
                <NavLink to={to} end={to === "/"} className={itemClassName}>
                  <Icon />
                  {label}
                  {count !== undefined && count > 0 && (
                    <span className="mono ml-auto pl-2 text-[0.6875rem] text-ink-3">
                      <span className="sr-only">(do realizacji: </span>
                      {count}
                      <span className="sr-only">)</span>
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {stores.length > 0 && (
        <div className="mt-auto hidden flex-col gap-1.5 border-t border-line px-1.5 pt-2.5 lg:flex">
          <h2 className="eyebrow text-[0.625rem] text-ink-3">Sklepy</h2>
          <ul className="flex flex-col">
            {stores.map((store) => (
              <li key={store.id}>
                <Form method="post" action="/store-scope">
                  <input type="hidden" name="redirect_to" value={location.pathname} />
                  <button
                    type="submit"
                    name="store"
                    value={store.id}
                    aria-pressed={store.id === storeId}
                    className={cx(
                      "flex w-full cursor-pointer items-center gap-2 rounded-xs py-1 text-left text-xs text-ink hover:text-ink-2 aria-pressed:font-semibold",
                      !store.is_active && "text-ink-3",
                    )}
                  >
                    <StoreDot theme={store.theme} />
                    <span className="truncate">{store.name}</span>
                    {store.is_primary && (
                      <span className="mono ml-auto text-[0.625rem] font-normal text-ink-3">
                        główny
                      </span>
                    )}
                  </button>
                </Form>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        to="/styleguide"
        className="hidden px-1.5 text-xs text-ink-3 underline-offset-3 hover:text-ink hover:underline lg:block"
      >
        Design system
      </Link>
    </aside>
  );
}
