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

export function CategorySideNav({ links, current }: { links: CategoryLinks; current: Category }) {
  return (
    <SideNav
      label="Podkategorie"
      heading={links.heading}
      items={links.items.map((item) => ({
        href: categoryHref(item),
        label: item.name,
        current: item.id === current.id,
      }))}
    />
  );
}

export function CategoryChips({ links }: { links: CategoryLinks }) {
  return (
    <nav aria-label="Podkategorie na telefonie" className="-mx-4 overflow-x-auto px-4">
      <ul className="m-0 flex list-none gap-2 p-0">
        {links.items.map((item) => (
          <li key={item.id}>
            <NavLink
              to={categoryHref(item)}
              className={({ isActive }) =>
                cx(buttonClassName({ variant: isActive ? "ink" : "secondary", size: "sm" }))
              }
            >
              {item.name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
