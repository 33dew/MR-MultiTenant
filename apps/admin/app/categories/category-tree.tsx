import { buttonClassName, cx } from "@multitenant/ui";
import { Form, Link, useLocation } from "react-router";

import { StoreDot } from "~/components/store-dot";
import { type AdminCategory, flattenCategories, type LayoutStore } from "~/lib/admin-data";

export interface StoreTabsProps {
  stores: readonly Pick<LayoutStore, "id" | "name" | "theme">[];
  storeId: number | null;
  label: string;
}

export function StoreTabs({ stores, storeId, label }: StoreTabsProps) {
  const location = useLocation();

  return (
    <Form method="post" action="/store-scope" aria-label={label} className="self-start">
      <input type="hidden" name="redirect_to" value={location.pathname} />
      <div className="inline-flex flex-wrap overflow-hidden rounded-xs border border-line-strong">
        {stores.map((store) => (
          <button
            key={store.id}
            type="submit"
            name="store"
            value={store.id}
            aria-pressed={store.id === storeId}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium text-ink-2 not-first:border-l not-first:border-line-strong hover:text-ink aria-pressed:bg-ink aria-pressed:text-bg"
          >
            <StoreDot theme={store.theme} />
            {store.name}
          </button>
        ))}
      </div>
    </Form>
  );
}

export interface CategoryTreeProps {
  tree: readonly AdminCategory[];
  storeName: string;
  currentId?: number;
}

export function CategoryTree({ tree, storeName, currentId }: CategoryTreeProps) {
  return (
    <ul aria-label={`Kategorie sklepu ${storeName}`} className="border border-line bg-surface">
      {flattenCategories(tree).map(({ category, depth }) => (
        <li
          key={category.id}
          className={cx(
            "flex h-8.5 items-center gap-2 border-b border-line pr-3 last:border-0",
            category.id === currentId && "bg-sunk",
          )}
          style={{ paddingLeft: `${0.75 + depth * 1.25}rem` }}
        >
          <Link
            to={`/categories/${category.id}`}
            aria-current={category.id === currentId ? "page" : undefined}
            className={cx(
              "truncate no-underline hover:underline",
              depth === 0 ? "font-semibold" : "text-ink",
            )}
          >
            {category.name}
          </Link>
          <span className="mono truncate text-[0.6875rem] text-ink-3">/{category.slug}</span>
          <span className="mono ml-auto text-[0.6875rem] text-ink-3">
            {category.products_count ?? 0}
            <span className="sr-only"> produktów</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function CategoryTreeEmpty() {
  return (
    <p className="border border-dashed border-line-strong p-4 text-ink-2">
      Ten sklep nie ma jeszcze kategorii.{" "}
      <Link
        to="/categories"
        className={cx(buttonClassName({ variant: "ghost", size: "sm" }), "h-auto px-0 underline")}
      >
        Dodaj pierwszą
      </Link>
    </p>
  );
}
