import { cx } from "@multitenant/ui";
import { Link, NavLink } from "react-router";

import { APP_NAME, navigation } from "~/navigation";

const itemBase =
  "flex h-9 shrink-0 items-center rounded-sm px-3 text-body-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const itemIdle = "text-ink-secondary hover:bg-canvas-soft hover:text-ink";
const itemActive = "bg-accent-soft font-medium text-accent-text";

export function Sidebar() {
  return (
    <aside className="flex flex-col gap-4 border-hairline border-b bg-canvas px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0 lg:px-3 lg:py-6">
      <Link
        to="/"
        className="flex flex-col rounded-xs px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="inline-flex items-center gap-2 text-heading-sm text-ink">
          <span aria-hidden="true" className="size-3 rounded-xs bg-accent" />
          MultiTenant
        </span>
        <span className="text-caption text-ink-mute">{APP_NAME}</span>
      </Link>

      <nav aria-label="Sekcje panelu" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <ul className="flex gap-1 lg:flex-col">
          {navigation.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => cx(itemBase, isActive ? itemActive : itemIdle)}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="hidden border-hairline border-t pt-4 lg:mt-auto lg:block">
        <Link to="/styleguide" className={cx(itemBase, itemIdle)}>
          Design system
        </Link>
      </div>
    </aside>
  );
}
