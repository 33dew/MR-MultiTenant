import { describe, expect, it } from "vitest";

import { pageMeta } from "./meta";

describe("pageMeta", () => {
  it("adds the store name to the title", () => {
    expect(pageMeta("Zabawki", { title: "Pojazdy" })).toEqual([{ title: "Pojazdy · Zabawki" }]);
  });

  it("does not repeat the store name on the home page", () => {
    expect(pageMeta("Zabawki", { title: "Zabawki" })).toEqual([{ title: "Zabawki" }]);
  });

  it("adds a description and noindex when given", () => {
    expect(pageMeta("Zabawki", { title: "Szukaj", description: "Wyniki", noindex: true })).toEqual([
      { title: "Szukaj · Zabawki" },
      { name: "description", content: "Wyniki" },
      { name: "robots", content: "noindex" },
    ]);
  });

  it("skips an empty description", () => {
    expect(pageMeta(undefined, { title: "Szukaj", description: null })).toEqual([
      { title: "Szukaj" },
    ]);
  });
});
