import { type BlockData, emptyBlockData, normalizePage, PageRender } from "@multitenant/blocks";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

function media(id: number, alt = "") {
  return {
    id,
    url: `/m/${id}/1600.webp`,
    alt,
    width: 1600,
    height: 1000,
    focalPoint: { x: 30, y: 70 },
    variants: [
      { width: 400, height: 250, url: `/m/${id}/400.webp` },
      { width: 1600, height: 1000, url: `/m/${id}/1600.webp` },
    ],
  };
}

const data: BlockData = {
  ...emptyBlockData,
  media: { "1": media(1, "Warsztat z drukarkami"), "2": media(2), "3": media(3, "Szpula") },
};

function render(content: unknown[]): string {
  const page = normalizePage({ root: { props: {} }, content });

  return renderToString(createElement(PageRender, { page, data }));
}

describe("block images", () => {
  it("loads the hero image eagerly with a responsive source set", () => {
    const html = render([{ type: "Hero", props: { id: "hero", title: "Druk 3D", imageId: 1 } }]);

    expect(html).toContain('srcSet="/m/1/400.webp 400w, /m/1/1600.webp 1600w"');
    expect(html).toContain('loading="eager"');
    expect(html).toContain('width="1600" height="1000"');
    expect(html).toContain('alt="Warsztat z drukarkami"');
    expect(html).toContain("object-position:30% 70%");
  });

  it("loads images below the hero lazily and prefers the alt text of the block", () => {
    const html = render([
      {
        type: "TextImage",
        props: { id: "text", title: "O nas", imageId: 1, imageAlt: "Nasz warsztat" },
      },
    ]);

    expect(html).toContain('loading="lazy"');
    expect(html).toContain('alt="Nasz warsztat"');
  });

  it("renders gallery thumbnails as links to the full image and skips missing media", () => {
    const html = render([
      {
        type: "Gallery",
        props: {
          id: "gallery",
          title: "Realizacje",
          layout: "grid",
          items: [
            { imageId: 2, alt: "Uchwyt", caption: "Uchwyt na telefon" },
            { imageId: 3, alt: "", caption: "" },
            { imageId: 99, alt: "Brak", caption: "" },
          ],
        },
      },
    ]);

    expect(html).toContain("Realizacje");
    expect(html).toContain('href="/m/2/1600.webp"');
    expect(html).toContain('alt="Uchwyt"');
    expect(html).toContain('alt="Szpula"');
    expect(html).toContain("Uchwyt na telefon");
    expect(html).not.toContain("Brak");
  });

  it("hides a gallery without any image", () => {
    const html = render([
      { type: "Gallery", props: { id: "empty", title: "Pusta", layout: "carousel", items: [] } },
    ]);

    expect(html).not.toContain("Pusta");
  });
});
