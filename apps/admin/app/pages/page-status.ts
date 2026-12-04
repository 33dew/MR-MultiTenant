import type { BadgeMark, BadgeTone } from "@multitenant/ui";

export const HOME_PAGE_SLUG = "home";
export const PAGE_SLUG = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export interface PageState {
  is_published: boolean;
  has_unpublished_changes: boolean;
}

export interface PageStatus {
  label: string;
  tone: BadgeTone;
  mark: BadgeMark;
}

export function pageStatus(page: PageState | null): PageStatus {
  if (page === null) {
    return { label: "Układ domyślny", tone: "neutral", mark: "hollow" };
  }

  if (!page.is_published) {
    return { label: "Szkic", tone: "neutral", mark: "hollow" };
  }

  return page.has_unpublished_changes
    ? { label: "Nieopublikowane zmiany", tone: "warning", mark: "half" }
    : { label: "Opublikowana", tone: "success", mark: "dot" };
}

export function defaultPageTitle(slug: string): string {
  return slug === HOME_PAGE_SLUG ? "Strona główna" : slug;
}

export function pageEditorHref(storeId: number, slug: string): string {
  return `/pages/${storeId}/${slug}`;
}
