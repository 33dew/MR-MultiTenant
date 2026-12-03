import { cx } from "@multitenant/ui";
import { NavLink } from "react-router";

import { type Category, categoryHref, childrenOf } from "~/catalogue/categories";

const topLink =
  "inline-flex h-10 items-center rounded-sm px-3 text-body-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function linkClassName({ isActive }: { isActive: boolean }) {
  return cx(topLink, isActive ? "text-accent-text" : "text-ink-secondary hover:text-ink");
}

export function CategoryNav({ categories }: { categories: readonly Category[] }) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <ul className="flex items-center gap-1">
      {categories.map((category) => {
        const children = childrenOf(category);

        return (
          <li key={category.id} className="group relative">
            <NavLink to={categoryHref(category)} className={linkClassName}>
              {category.name}
              {children.length > 0 && (
                <span aria-hidden="true" className="ml-1.5 text-caption text-ink-mute">
                  ▾
                </span>
              )}
            </NavLink>
            {children.length > 0 && (
              <div className="invisible absolute top-full left-0 z-20 pt-1 opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                <ul className="flex min-w-56 flex-col rounded-md border border-hairline bg-surface-raised p-1.5 shadow-floating">
                  {children.map((child) => (
                    <li key={child.id}>
                      <NavLink
                        to={categoryHref(child)}
                        className={({ isActive }) =>
                          cx(
                            "flex h-9 items-center rounded-sm px-3 text-body-sm focus-visible:outline-2 focus-visible:outline-accent",
                            isActive
                              ? "bg-accent-soft text-accent-text"
                              : "text-ink-secondary hover:bg-canvas-soft hover:text-ink",
                          )
                        }
                      >
                        {child.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CategoryTreeList({
  categories,
  depth,
}: {
  categories: readonly Category[];
  depth: number;
}) {
  return (
    <ul className={cx("flex flex-col", depth > 0 && "ml-3 border-l border-hairline pl-3")}>
      {categories.map((category) => (
        <li key={category.id}>
          <NavLink
            to={categoryHref(category)}
            className={({ isActive }) =>
              cx(
                "flex min-h-10 items-center rounded-sm px-2 text-body focus-visible:outline-2 focus-visible:outline-accent",
                isActive ? "text-accent-text" : "text-ink hover:bg-canvas-soft",
                depth === 0 && "font-medium",
              )
            }
          >
            {category.name}
          </NavLink>
          {childrenOf(category).length > 0 && (
            <CategoryTreeList categories={childrenOf(category)} depth={depth + 1} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function CategoryTree({ categories }: { categories: readonly Category[] }) {
  return <CategoryTreeList categories={categories} depth={0} />;
}
