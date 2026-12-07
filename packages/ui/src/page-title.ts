export const DEFAULT_TITLE_TEMPLATE = "{title} · {store}";

export function formatPageTitle(template: string | null, title: string, storeName: string): string {
  const page = title.replace(/\s+/g, " ").trim();

  if (page === "" || page === storeName) {
    return storeName;
  }

  return (template ?? DEFAULT_TITLE_TEMPLATE)
    .replaceAll("{title}", page)
    .replaceAll("{store}", storeName)
    .replace(/\s+/g, " ")
    .trim();
}
