import type { AdminStore } from "~/lib/admin-data";

export const TITLE_LIMIT = 60;
export const DESCRIPTION_LIMIT = 160;

export function squish(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function clip(text: string, limit: number): string {
  const value = squish(text);

  if (value.length <= limit) {
    return value;
  }

  const cut = value.slice(0, limit - 1);
  const space = cut.lastIndexOf(" ");

  return `${(space > limit / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

export function slugPreview(name: string): string {
  return name
    .replace(/[łŁ]/g, "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function previewUrl(host: string | null, path: string): string {
  const segments = path
    .split("/")
    .filter((segment) => segment !== "")
    .map((segment) => decodeURIComponent(segment));

  return [host ?? "twojsklep.pl", ...segments].join(" › ");
}

export interface PreviewStore {
  host: string | null;
  name: string;
  titleTemplate: string | null;
}

type PreviewSource = Pick<AdminStore, "name" | "domains" | "title_template">;

export function previewStore(store: PreviewSource | null | undefined): PreviewStore | null {
  return store === null || store === undefined
    ? null
    : { host: storeHost(store), name: store.name, titleTemplate: store.title_template ?? null };
}

export function scopedPreviewStore(
  store: PreviewSource | null,
  stores: ReadonlyArray<PreviewSource & Pick<AdminStore, "is_primary">>,
): PreviewStore | null {
  return previewStore(store ?? stores.find((item) => item.is_primary) ?? stores[0]);
}

export function storeHost(store: Pick<AdminStore, "domains"> | null | undefined): string | null {
  const domains = store?.domains ?? [];

  return (domains.find((domain) => domain.is_primary) ?? domains[0])?.host ?? null;
}
