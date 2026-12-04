import { describe, expect, it } from "vitest";

import { normalizePage } from "./defaults";
import { isSafeHref, safeHref } from "./links";

describe("isSafeHref", () => {
  it.each(["/ok", "/c/doniczki?sort=newest", "#na-zamowienie"])("accepts %s", (href) => {
    expect(isSafeHref(href)).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/ok\nx",
    "#",
    "",
    "katalog",
  ])("rejects %s", (href) => {
    expect(isSafeHref(href)).toBe(false);
  });

  it("rejects values that are not strings", () => {
    expect(safeHref(42)).toBe("");
  });
});

describe("normalizePage links", () => {
  it("clears call-to-action links that leave the store", () => {
    const page = normalizePage({
      root: { props: {} },
      content: [
        {
          type: "Hero",
          props: {
            id: "hero",
            primaryLabel: "Kup",
            primaryHref: "javascript:alert(1)",
            secondaryLabel: "Więcej",
            secondaryHref: "/ok",
          },
        },
        {
          type: "Banner",
          props: { id: "banner", ctaLabel: "Zobacz", ctaHref: "https://evil.example" },
        },
      ],
    });

    expect(page.content[0]?.props).toMatchObject({ primaryHref: "", secondaryHref: "/ok" });
    expect(page.content[1]?.props).toMatchObject({ ctaHref: "" });
  });

  it("drops link tiles with an unsafe target", () => {
    const page = normalizePage({
      root: { props: {} },
      content: [
        {
          type: "LinkTiles",
          props: {
            id: "tiles",
            items: [
              { label: "Zło", text: "", href: "javascript:alert(1)" },
              { label: "Obcy", text: "", href: "https://evil.example" },
              { label: "Protokół", text: "", href: "//evil.example" },
              { label: "Dostawa", text: "", href: "/ok" },
            ],
          },
        },
      ],
    });

    expect(page.content[0]?.props).toMatchObject({
      items: [{ label: "Dostawa", text: "", href: "/ok" }],
    });
  });
});
