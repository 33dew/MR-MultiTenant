import { buttonClassName, cx, SideNav } from "@multitenant/ui";
import { NavLink } from "react-router";

import { type Category, categoryHref, childrenOf } from "~/catalogue/categories";

export interface CategoryLinks {
  heading: string;
  items: Category[];
}

export function categoryLinks(path: readonly Category[]): CategoryLinks | null {
  const current = path.at(-1);

  if (current === undefined) {
    return null;
  }

  if (childrenOf(current).length > 0) {
    return { heading: current.name, items: childrenOf(current) };
  }

  const parent = path.at(-2);

  return parent === undefined ? null : { heading: parent.name, items: childrenOf(parent) };
}

export type CategoryCounts = ReadonlyMap<string, number>;

export function CategorySideNav({
  links,
  current,
  counts,
  search = "",
}: {
  links: CategoryLinks;
  current: Category;
  counts?: CategoryCounts;
  search?: string;
}) {
  return (
    <SideNav
      label="Podkategorie"
      heading={links.heading}
      items={links.items.map((item) => ({
        href: `${categoryHref(item)}${search}`,
        label: item.name,
        current: item.id === current.id,
        count: counts?.get(item.slug),
      }))}
    />
  );
}

export function CategoryChips({
  links,
  counts,
  search = "",
}: {
  links: CategoryLinks;
  counts?: CategoryCounts;
  search?: string;
}) {
  return (
    <nav aria-label="Podkategorie na telefonie" className="-mx-4 overflow-x-auto px-4">
      <ul className="m-0 flex list-none gap-2 p-0">
        {links.items.map((item) => (
          <li key={item.id}>
            <NavLink
              to={`${categoryHref(item)}${search}`}
              className={({ isActive }) =>
                cx(buttonClassName({ variant: isActive ? "ink" : "secondary", size: "sm" }))
              }
            >
              {item.name}
              {counts?.has(item.slug) === true && (
                <span className="mono text-[0.6875rem] opacity-70">{counts.get(item.slug)}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
