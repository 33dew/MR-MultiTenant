import { ChevronRightIcon, cx, type ImageTint, ProductImage, UiLink } from "@multitenant/ui";
import { useId } from "react";

import { anchorId, findCategory } from "../data";
import type { BlockCategory, BlockData, CategoryTilesProps } from "../types";
import { present, Section, SectionHeading } from "./shared";

interface Tile {
  category: BlockCategory;
  description: string;
}

function ordinal(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function tiles(items: CategoryTilesProps["items"] | undefined, data: BlockData): Tile[] {
  if (items === undefined || items.length === 0) {
    return data.categories.map((category) => ({ category, description: "" }));
  }

  return items.flatMap((item) => {
    const category = findCategory(data.categories, item.category);

    return category === null ? [] : [{ category, description: item.description }];
  });
}

function summary({ category, description }: Tile): string {
  return present(description)
    ? description
    : category.children.map((child) => child.name).join(" · ");
}

function Ledger({ items }: { items: Tile[] }) {
  return (
    <ol className="m-0 list-none border-t border-ink p-0">
      {items.map((tile, index) => (
        <li key={tile.category.slug}>
          <UiLink
            href={tile.category.href}
            className="group flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line py-5 text-ink no-underline md:py-7"
          >
            <span className="mono w-12 text-xs text-ink-3">{ordinal(index)}</span>
            <span className="heading flex-[1_1_380px] text-h3 group-hover:text-accent-text md:text-[3.25rem] md:leading-none">
              {tile.category.name}
            </span>
            {summary(tile) !== "" && (
              <span className="flex-[1_1_260px] text-sm text-ink-2">{summary(tile)}</span>
            )}
            <ChevronRightIcon className="text-ink-3 md:hidden" />
          </UiLink>
        </li>
      ))}
    </ol>
  );
}

function Index({ items }: { items: Tile[] }) {
  return (
    <ol className="m-0 grid list-none grid-cols-1 gap-x-16 border-t-2 border-ink p-0 lg:grid-cols-2">
      {items.map((tile, index) => (
        <li key={tile.category.slug}>
          <UiLink
            href={tile.category.href}
            className="group grid grid-cols-[2.75rem_1fr_auto] items-center gap-3 border-b border-line py-4 text-ink no-underline"
          >
            <span className="mono font-semibold text-accent-text">{ordinal(index)}</span>
            <span className="flex flex-col">
              <span className="heading text-h4 group-hover:text-accent-text">
                {tile.category.name}
              </span>
              {summary(tile) !== "" && (
                <span className="text-sm text-ink-2">{summary(tile)}</span>
              )}
            </span>
            <ChevronRightIcon className="text-ink-3" />
          </UiLink>
        </li>
      ))}
    </ol>
  );
}

function Cards({ items }: { items: Tile[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))]">
      {items.map((tile, index) => (
        <li key={tile.category.slug}>
          <UiLink
            href={tile.category.href}
            className="group flex flex-col gap-3.5 text-ink no-underline"
          >
            <ProductImage
              tint={((index % 4) + 1) as ImageTint}
              className="aspect-4/3 rounded-md border-2 border-ink"
            />
            <span className="heading text-h3 group-hover:underline">
              {tile.category.name} <span aria-hidden="true">→</span>
            </span>
            {present(tile.description) && (
              <span className="text-sm text-ink-2">{tile.description}</span>
            )}
          </UiLink>
        </li>
      ))}
    </ul>
  );
}

export function CategoryTiles({
  data,
  title,
  items,
  linkLabel,
  linkHref,
}: CategoryTilesProps & { data: BlockData }) {
  const headingId = useId();
  const visible = tiles(items, data);

  if (visible.length === 0) {
    return null;
  }

  return (
    <Section
      id={anchorId(title ?? "")}
      labelledBy={present(title) ? headingId : undefined}
      className="shell"
    >
      {present(title) && (
        <SectionHeading
          id={headingId}
          title={title}
          linkLabel={linkLabel}
          linkHref={linkHref}
          className={cx(data.preset === "druk" && "md:mb-5")}
        />
      )}
      {data.preset === "zabawki" ? (
        <Cards items={visible} />
      ) : data.preset === "auto" ? (
        <Index items={visible} />
      ) : (
        <Ledger items={visible} />
      )}
    </Section>
  );
}
