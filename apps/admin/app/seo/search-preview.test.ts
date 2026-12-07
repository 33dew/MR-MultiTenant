import { describe, expect, it } from "vitest";

import {
  clip,
  previewStore,
  previewUrl,
  scopedPreviewStore,
  slugPreview,
  squish,
  storeHost,
} from "./search-preview";

describe("clip", () => {
  it("keeps short text and collapses whitespace", () => {
    expect(clip("  Lampa \n księżyc  ", 60)).toBe("Lampa księżyc");
    expect(squish("a\t\tb")).toBe("a b");
  });

  it("cuts long text at a word boundary like a search result", () => {
    expect(clip("Drukujemy modele aut w skali 1:43, malowane ręcznie.", 30)).toBe(
      "Drukujemy modele aut w skali…",
    );
  });

  it("cuts a single long word mid-way", () => {
    expect(clip("a".repeat(20), 10)).toBe(`${"a".repeat(9)}…`);
  });
});

describe("slugPreview", () => {
  it("mirrors the slug the API creates from a Polish name", () => {
    expect(slugPreview("Żółta łódź — 1:43!")).toBe("zolta-lodz-1-43");
    expect(slugPreview("  ")).toBe("");
  });
});

describe("previewUrl", () => {
  it("renders the path as breadcrumbs", () => {
    expect(previewUrl("druk.pl", "/p/lampa-ksiezyc")).toBe("druk.pl › p › lampa-ksiezyc");
    expect(previewUrl(null, "/")).toBe("twojsklep.pl");
  });

  it("decodes encoded segments", () => {
    expect(previewUrl("druk.pl", "/c/%C5%BC%C3%B3%C5%82w")).toBe("druk.pl › c › żółw");
  });
});

describe("storeHost", () => {
  it("prefers the primary domain", () => {
    expect(
      storeHost({
        domains: [
          { id: 1, host: "auto.localhost", is_primary: false },
          { id: 2, host: "auto.pl", is_primary: true },
        ],
      }),
    ).toBe("auto.pl");
    expect(storeHost({ domains: [] })).toBeNull();
    expect(storeHost(undefined)).toBeNull();
  });
});

describe("previewStore", () => {
  const auto = {
    name: "Auto",
    is_primary: false,
    title_template: "{title} | {store}",
    domains: [{ id: 1, host: "auto.pl", is_primary: true }],
  };
  const druk = {
    name: "Druk",
    is_primary: true,
    domains: [{ id: 2, host: "druk.pl", is_primary: true }],
  };

  it("keeps the host, name and title template the search result shows", () => {
    expect(previewStore(auto)).toEqual({
      host: "auto.pl",
      name: "Auto",
      titleTemplate: "{title} | {store}",
    });
    expect(previewStore(druk)?.titleTemplate).toBeNull();
    expect(previewStore(null)).toBeNull();
  });

  it("uses the store in scope, then the primary store", () => {
    expect(scopedPreviewStore(auto, [auto, druk])?.host).toBe("auto.pl");
    expect(scopedPreviewStore(null, [auto, druk])?.host).toBe("druk.pl");
    expect(scopedPreviewStore(null, [])).toBeNull();
  });
});
