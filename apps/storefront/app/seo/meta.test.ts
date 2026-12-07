import { describe, expect, it } from "vitest";

import { pageMeta, pageTitle, robotsContent } from "./meta";
import { seoStore } from "./test-store";

function find(descriptors: ReturnType<typeof pageMeta>, key: string): string | undefined {
  for (const descriptor of descriptors) {
    if ("title" in descriptor && key === "title") {
      return descriptor.title;
    }

    if ("name" in descriptor && descriptor.name === key) {
      return descriptor.content;
    }

    if ("property" in descriptor && descriptor.property === key) {
      return descriptor.content;
    }

    if ("rel" in descriptor && descriptor.rel === key) {
      return descriptor.href;
    }
  }

  return undefined;
}

describe("pageTitle", () => {
  it("adds the store name with the default template", () => {
    expect(pageTitle(seoStore(), "Doniczki")).toBe("Doniczki · Druk 3D");
  });

  it("uses the store template", () => {
    const store = seoStore();
    store.seo.titleTemplate = "{title} | {store} – druk 3D";

    expect(pageTitle(store, "Doniczki")).toBe("Doniczki | Druk 3D – druk 3D");
  });

  it("does not repeat the store name on the home page", () => {
    expect(pageTitle(seoStore(), "Druk 3D")).toBe("Druk 3D");
  });
});

describe("robotsContent", () => {
  it("indexes by default and keeps links followed on private pages", () => {
    expect(robotsContent(seoStore())).toBe("index, follow");
    expect(robotsContent(seoStore(), true)).toBe("noindex, follow");
  });

  it("closes the whole store when indexing is switched off", () => {
    const store = seoStore();
    store.seo.indexable = false;

    expect(robotsContent(store)).toBe("noindex, nofollow");
  });
});

describe("pageMeta", () => {
  it("builds the title, description, canonical and social tags", () => {
    const meta = pageMeta(seoStore(), {
      title: "Lampka Warstwa",
      description: "Lampka drukowana spiralnie.",
      path: "/p/lampka-warstwa",
      image: "https://cdn.example.com/lampka.jpg",
      type: "product",
    });

    expect(find(meta, "title")).toBe("Lampka Warstwa · Druk 3D");
    expect(find(meta, "description")).toBe("Lampka drukowana spiralnie.");
    expect(find(meta, "robots")).toBe("index, follow");
    expect(find(meta, "canonical")).toBe("https://druk3d.pl/p/lampka-warstwa");
    expect(find(meta, "og:url")).toBe("https://druk3d.pl/p/lampka-warstwa");
    expect(find(meta, "og:type")).toBe("product");
    expect(find(meta, "og:locale")).toBe("pl_PL");
    expect(find(meta, "og:image")).toBe("https://cdn.example.com/lampka.jpg");
    expect(find(meta, "twitter:card")).toBe("summary_large_image");
    expect(find(meta, "twitter:title")).toBe("Lampka Warstwa · Druk 3D");
  });

  it("falls back to the store description and image", () => {
    const store = seoStore({ logoUrl: "https://cdn.example.com/logo.svg" });
    const meta = pageMeta(store, { title: "Katalog", description: null, path: "/katalog" });

    expect(find(meta, "description")).toBe("Wydruki 3D z magazynu i na zamówienie.");
    expect(find(meta, "og:image")).toBe("https://cdn.example.com/logo.svg");

    store.seo.image = {
      url: "https://cdn.example.com/og.webp",
      width: 1600,
      height: 840,
      alt: "Warsztat z drukarkami",
    };
    const shared = pageMeta(store, { title: "Katalog" });

    expect(find(shared, "og:image")).toBe("https://cdn.example.com/og.webp");
    expect(find(shared, "og:image:width")).toBe("1600");
    expect(find(shared, "og:image:height")).toBe("840");
    expect(find(shared, "og:image:alt")).toBe("Warsztat z drukarkami");
    expect(find(shared, "twitter:image:alt")).toBe("Warsztat z drukarkami");
  });

  it("does not describe the store image when the page has its own", () => {
    const store = seoStore();
    store.seo.image = { url: "https://cdn.example.com/og.webp", width: 1600, height: 840, alt: "" };
    const meta = pageMeta(store, { title: "Lampa", image: "https://cdn.example.com/lampa.jpg" });

    expect(find(meta, "og:image")).toBe("https://cdn.example.com/lampa.jpg");
    expect(find(meta, "og:image:width")).toBeUndefined();
  });

  it("points a filtered listing at the clean one and keeps it out of the index", () => {
    const meta = pageMeta(seoStore(), {
      title: "Doniczki",
      path: "/c/doniczki?dostepnosc=w-magazynie",
      canonicalPath: "/c/doniczki",
      noindex: true,
    });

    expect(find(meta, "robots")).toBe("noindex, follow");
    expect(find(meta, "canonical")).toBe("https://druk3d.pl/c/doniczki");
  });

  it("leaves out the canonical of a private page", () => {
    const meta = pageMeta(seoStore(), { title: "Koszyk", noindex: true });

    expect(find(meta, "canonical")).toBeUndefined();
    expect(find(meta, "og:url")).toBeUndefined();
    expect(find(meta, "twitter:card")).toBe("summary");
  });

  it("keeps the title and robots without a store", () => {
    expect(pageMeta(undefined, { title: "Błąd", noindex: true })).toEqual([
      { title: "Błąd" },
      { name: "robots", content: "noindex, follow" },
    ]);
  });
});
