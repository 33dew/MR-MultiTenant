import { describe, expect, it } from "vitest";

import { defaultPageTitle, PAGE_SLUG, pageEditorHref, pageStatus } from "./page-status";

describe("pageStatus", () => {
  it("tells a missing page, a draft, a published page and unpublished changes apart", () => {
    expect(pageStatus(null).label).toBe("Układ domyślny");
    expect(pageStatus({ is_published: false, has_unpublished_changes: true }).label).toBe("Szkic");
    expect(pageStatus({ is_published: true, has_unpublished_changes: false })).toMatchObject({
      label: "Opublikowana",
      tone: "success",
    });
    expect(pageStatus({ is_published: true, has_unpublished_changes: true })).toMatchObject({
      label: "Nieopublikowane zmiany",
      tone: "warning",
    });
  });
});

describe("page helpers", () => {
  it("names the home page and builds the editor path", () => {
    expect(defaultPageTitle("home")).toBe("Strona główna");
    expect(defaultPageTitle("o-nas")).toBe("o-nas");
    expect(pageEditorHref(2, "home")).toBe("/pages/2/home");
  });

  it("accepts the slugs the API accepts", () => {
    expect(PAGE_SLUG.test("home")).toBe(true);
    expect(PAGE_SLUG.test("o-nas")).toBe(true);
    expect(PAGE_SLUG.test("-home")).toBe(false);
    expect(PAGE_SLUG.test("Home")).toBe(false);
  });
});
