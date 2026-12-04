import {
  buttonClassName,
  ChevronDownIcon,
  ChevronRightIcon,
  cx,
  type StorePreset,
} from "@multitenant/ui";
import { type RefObject, type SyntheticEvent, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { type Category, categoryHref, categoryPath, childrenOf } from "~/catalogue/categories";
import { CATALOGUE_PATH } from "~/catalogue/listing";

export const NEWEST_PATH = `${CATALOGUE_PATH}?sort=newest`;

export function ordinal(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function currentCategorySlug(pathname: string): string | null {
  const match = /^\/c\/([^/]+)/.exec(pathname);

  if (match?.[1] === undefined) {
    return null;
  }

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function useCurrentBranch(categories: readonly Category[]): Category[] {
  const { pathname } = useLocation();
  const slug = currentCategorySlug(pathname);

  return slug === null ? [] : categoryPath(categories, slug);
}

function openDetails(root: HTMLElement): HTMLDetailsElement[] {
  return [root, ...root.querySelectorAll("details")].filter(
    (element): element is HTMLDetailsElement =>
      element instanceof HTMLDetailsElement && element.open,
  );
}

export function useDismissibleDetails(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      const container = root.current;

      if (container !== null && event.target instanceof Node && !container.contains(event.target)) {
        for (const details of openDetails(container)) {
          details.open = false;
        }
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      const container = root.current;

      if (event.key !== "Escape" || container === null) {
        return;
      }

      for (const details of openDetails(container)) {
        details.open = false;
        details.querySelector("summary")?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [root]);
}

function closeOtherDetails(event: SyntheticEvent<HTMLDetailsElement>, root: HTMLElement | null) {
  const current = event.currentTarget;

  if (!current.open || root === null) {
    return;
  }

  for (const details of openDetails(root)) {
    if (details !== current) {
      details.open = false;
    }
  }
}

const summaryClassName = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

function MegaMenu({
  categories,
  current,
}: {
  categories: readonly Category[];
  current: readonly Category[];
}) {
  const root = useRef<HTMLDivElement>(null);

  useDismissibleDetails(root);

  const itemClassName =
    "flex h-full items-center gap-1.5 text-[0.9375rem] font-semibold text-ink no-underline hover:text-accent-text aria-[current]:shadow-[inset_0_-2px_0_var(--accent)]";

  return (
    <div ref={root} className="shell">
      <ul className="m-0 flex min-h-12 list-none flex-wrap items-stretch gap-x-7 gap-y-1 p-0">
        {categories.map((category, index) => {
          const children = childrenOf(category);

          return (
            <li key={category.id} className="flex">
              {children.length === 0 ? (
                <NavLink to={categoryHref(category)} className={itemClassName}>
                  {category.name}
                </NavLink>
              ) : (
                <details
                  name="kategorie"
                  onToggle={(event) => closeOtherDetails(event, root.current)}
                  className="group flex"
                >
                  <summary
                    aria-current={current[0]?.id === category.id ? "true" : undefined}
                    className={cx(itemClassName, summaryClassName)}
                  >
                    {category.name}
                    <ChevronDownIcon
                      size={14}
                      className="transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="absolute inset-x-0 top-full z-20 border-y border-line bg-surface shadow-pop">
                    <div className="shell flex flex-wrap gap-x-14 gap-y-8 pt-8 pb-10">
                      <div className="flex flex-[1_1_200px] flex-col gap-3">
                        <p className="eyebrow text-ink-2">
                          {ordinal(index)} · {category.name}
                        </p>
                        <Link
                          to={categoryHref(category)}
                          className="heading text-h3 text-ink no-underline hover:text-accent-text"
                        >
                          Wszystko w kategorii
                        </Link>
                      </div>
                      <ul className="m-0 grid flex-[2_1_420px] list-none grid-cols-1 gap-x-8 p-0 sm:grid-cols-2">
                        {children.map((child) => (
                          <li key={child.id} className="border-b border-line">
                            <NavLink
                              to={categoryHref(child)}
                              className="flex items-center justify-between gap-3 py-3 text-ink no-underline hover:text-accent-text aria-[current=page]:font-semibold"
                            >
                              {child.name}
                              <ChevronRightIcon size={14} className="text-ink-3" />
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </details>
              )}
            </li>
          );
        })}
        <li className="ml-auto flex">
          <Link
            to={NEWEST_PATH}
            className="flex items-center text-[0.9375rem] text-ink no-underline hover:text-accent-text"
          >
            Nowości
          </Link>
        </li>
      </ul>
    </div>
  );
}

function NumberedBar({ categories }: { categories: readonly Category[] }) {
  return (
    <div className="shell">
      <ul className="m-0 flex min-h-11.5 list-none flex-wrap items-stretch gap-x-8 gap-y-1 border-t border-line p-0">
        {categories.map((category, index) => (
          <li key={category.id} className="flex">
            <NavLink
              to={categoryHref(category)}
              className="mono flex items-center gap-2 text-[0.8125rem] tracking-[0.06em] text-ink uppercase no-underline hover:text-accent-text aria-[current=page]:shadow-[inset_0_-2px_0_var(--accent)]"
            >
              <span className="text-accent-text">{ordinal(index)}</span>
              {category.name}
            </NavLink>
          </li>
        ))}
        <li className="ml-auto flex">
          <Link
            to={NEWEST_PATH}
            className="mono flex items-center text-[0.8125rem] tracking-[0.06em] text-ink-2 uppercase no-underline hover:text-ink"
          >
            Nowości
          </Link>
        </li>
      </ul>
    </div>
  );
}

function ChipBar({ categories }: { categories: readonly Category[] }) {
  return (
    <div className="shell">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0 pb-4">
        {categories.map((category) => (
          <li key={category.id}>
            <NavLink
              to={categoryHref(category)}
              className={cx(
                buttonClassName({ variant: "secondary", size: "sm" }),
                "h-9 font-bold aria-[current=page]:bg-accent aria-[current=page]:text-on-accent",
              )}
            >
              {category.name}
            </NavLink>
          </li>
        ))}
        <li className="ml-auto">
          <Link
            to={NEWEST_PATH}
            className={cx(buttonClassName({ variant: "ghost", size: "sm" }), "h-9")}
          >
            Nowości
          </Link>
        </li>
      </ul>
    </div>
  );
}

export function CategoryBar({
  preset,
  categories,
}: {
  preset: StorePreset;
  categories: readonly Category[];
}) {
  const current = useCurrentBranch(categories);
  const location = useLocation();

  if (preset === "auto") {
    return <NumberedBar categories={categories} />;
  }

  if (preset === "zabawki") {
    return <ChipBar categories={categories} />;
  }

  return <MegaMenu key={location.key} categories={categories} current={current} />;
}

export function CategoryList({ categories }: { categories: readonly Category[] }) {
  return (
    <ol className="m-0 list-none border-t border-ink p-0">
      {categories.map((category, index) => (
        <li key={category.id} className="border-b border-line">
          <NavLink
            to={categoryHref(category)}
            className="flex items-center gap-3.5 py-4 text-ink no-underline aria-[current=page]:text-accent-text"
          >
            <span className="mono text-xs text-ink-3">{ordinal(index)}</span>
            <span className="heading flex-1 text-h4">{category.name}</span>
            <ChevronRightIcon size={16} className="text-ink-3" />
          </NavLink>
          {childrenOf(category).length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0 pb-4 pl-8">
              {childrenOf(category).map((child) => (
                <li key={child.id}>
                  <NavLink
                    to={categoryHref(child)}
                    className={cx(
                      buttonClassName({ variant: "secondary", size: "sm" }),
                      "aria-[current=page]:border-ink",
                    )}
                  >
                    {child.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
