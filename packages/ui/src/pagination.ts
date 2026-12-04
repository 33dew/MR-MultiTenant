export type PageItem = number | `gap-${number}`;

export function pageItems(current: number, last: number): PageItem[] {
  if (last <= 7) {
    return Array.from({ length: last }, (_, index) => index + 1);
  }

  const pages = new Set([1, last, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
  const items: PageItem[] = [];

  for (const page of sorted) {
    const previous = items.at(-1);

    if (typeof previous === "number" && page - previous > 1) {
      items.push(page - previous === 2 ? previous + 1 : `gap-${previous}`);
    }

    items.push(page);
  }

  return items;
}
