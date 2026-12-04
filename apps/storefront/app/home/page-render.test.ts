import { emptyBlockData, normalizePage, PageRender } from "@multitenant/blocks";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

const page = normalizePage({
  root: { props: {} },
  content: [
    {
      type: "ProductGrid",
      props: {
        id: "picked",
        title: "Wybrane",
        source: "manual",
        limit: 4,
        products: [{ product: "constructor" }, { product: "toString" }, { product: "brak" }],
      },
    },
    {
      type: "ProductGrid",
      props: { id: "list", title: "Lista", source: "category", category: "constructor" },
    },
    {
      type: "Banner",
      props: { id: "banner", title: "Promocja", ctaLabel: "Zobacz", ctaHref: "/katalog" },
    },
  ],
});

describe("PageRender", () => {
  it("renders the page when picked products are missing or named like object members", () => {
    const html = renderToString(createElement(PageRender, { page, data: emptyBlockData }));

    expect(html).toContain("Promocja");
    expect(html).toContain('href="/katalog"');
    expect(html).not.toContain("Wybrane");
    expect(html).not.toContain("Lista");
  });
});
