import { describe, expect, it } from "vitest";

import { formatPageTitle } from "./page-title";

describe("formatPageTitle", () => {
  it("applies the store template", () => {
    expect(formatPageTitle("{title} | {store} – druk 3D", "Lampa", "Druk")).toBe(
      "Lampa | Druk – druk 3D",
    );
  });

  it("falls back to the default template", () => {
    expect(formatPageTitle(null, "Lampa", "Druk")).toBe("Lampa · Druk");
  });

  it("shows only the store name on its home page", () => {
    expect(formatPageTitle("{title} | {store}", "Druk", "Druk")).toBe("Druk");
    expect(formatPageTitle(null, "  ", "Druk")).toBe("Druk");
  });

  it("collapses whitespace from the title and the template", () => {
    expect(formatPageTitle("  {title}  |  {store} ", " Lampa \n księżyc ", "Druk")).toBe(
      "Lampa księżyc | Druk",
    );
  });
});
