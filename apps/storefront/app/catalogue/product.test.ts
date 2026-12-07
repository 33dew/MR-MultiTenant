import { describe, expect, it } from "vitest";

import {
  availabilityHeadline,
  availabilityNote,
  excerpt,
  productHref,
  sortedImages,
  workingDays,
} from "./product";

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

describe("workingDays", () => {
  it.each([
    [1, "1 dzień roboczy"],
    [3, "3 dni robocze"],
    [5, "5 dni roboczych"],
    [22, "22 dni robocze"],
  ])("names %i working days", (days, expected) => {
    expect(workingDays(days)).toBe(expected);
  });
});

describe("availability sentences", () => {
  it("states the lead time of a made to order product", () => {
    const product = {
      availability: "made_to_order" as const,
      lead_time_days: 4,
      stock_quantity: null,
    };

    expect(availabilityHeadline(product)).toBe("Na zamówienie — wyślemy w 4 dni robocze");
    expect(availabilityNote(product, false)).toBe(
      "Drukujemy po zamówieniu, wysyłka w 4 dni robocze od zaksięgowania płatności.",
    );
  });

  it("explains made to order without a lead time and stock states", () => {
    const madeToOrder = {
      availability: "made_to_order" as const,
      lead_time_days: null,
      stock_quantity: null,
    };

    expect(availabilityHeadline(madeToOrder)).toBeNull();
    expect(availabilityNote(madeToOrder, false)).toContain("Drukujemy po opłaceniu zamówienia");
    expect(
      availabilityNote(
        { availability: "in_stock", lead_time_days: null, stock_quantity: 9 },
        false,
      ),
    ).toBe("Jest w magazynie, wysyłamy od ręki.");
    expect(
      availabilityNote(
        { availability: "out_of_stock", lead_time_days: null, stock_quantity: 0 },
        false,
      ),
    ).toBe("Chwilowo niedostępny.");
  });
});
