import type { Crumb } from "@multitenant/ui";

export interface CrumbHandle {
  crumbs: (data: unknown) => Crumb[];
}

export function crumbs<Data = undefined>(build: (data: Data) => Crumb[]): CrumbHandle {
  return {
    crumbs: (data) => (data === undefined || data === null ? [] : build(data as Data)),
  };
}

export function trail(...items: Crumb[]): CrumbHandle {
  return { crumbs: () => items };
}

export function section(label: string, href?: string): CrumbHandle {
  return trail({ label, href });
}

function isCrumbHandle(value: unknown): value is CrumbHandle {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "crumbs") === "function"
  );
}

export function collectCrumbs(
  matches: ReadonlyArray<{ handle: unknown; loaderData: unknown }>,
): Crumb[] {
  const items = matches.flatMap((match) =>
    isCrumbHandle(match.handle) ? match.handle.crumbs(match.loaderData) : [],
  );

  return items.map((item, index) => (index === items.length - 1 ? { label: item.label } : item));
}
