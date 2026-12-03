import { describe, expect, it } from "vitest";

import { availability, excerpt, productHref, sortedImages } from "./product";

describe("availability", () => {
  it("has a Polish label for every state", () => {
    expect(availability.in_stock.label).toBe("Dostępny");
    expect(availability.out_of_stock.label).toBe("Niedostępny");
    expect(availability.made_to_order.label).toBe("Na zamówienie");
  });
});

describe("productHref", () => {
  it("links to the product page", () => {
    expect(productHref({ slug: "lampa-ksiezyc" })).toBe("/p/lampa-ksiezyc");
  });
});

describe("sortedImages", () => {
  it("orders by position, then id", () => {
    const images = [
      { id: 3, url: "/c.jpg", alt: null, position: 1 },
      { id: 2, url: "/b.jpg", alt: null, position: 0 },
      { id: 1, url: "/a.jpg", alt: null, position: 1 },
    ];

    expect(sortedImages(images).map((image) => image.id)).toEqual([2, 1, 3]);
  });

  it("handles missing images", () => {
    expect(sortedImages(undefined)).toEqual([]);
  });
});

describe("excerpt", () => {
  it("returns short text unchanged, with whitespace collapsed", () => {
    expect(excerpt("  Lampa\n\nw kształcie  księżyca. ")).toBe("Lampa w kształcie księżyca.");
  });

  it("cuts long text at a word boundary", () => {
    const text =
      "Uniwersalny uchwyt z regulowanym ramieniem, pasuje do telefonów od 4,7 do 6,9 cala.";

    expect(excerpt(text, 50)).toBe("Uniwersalny uchwyt z regulowanym ramieniem…");
  });

  it("returns null for empty descriptions", () => {
    expect(excerpt(null)).toBeNull();
    expect(excerpt("   ")).toBeNull();
  });
});
