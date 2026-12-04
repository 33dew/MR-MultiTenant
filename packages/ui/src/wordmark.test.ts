import { describe, expect, it } from "vitest";

import { wordmarkParts } from "./wordmark";

describe("wordmarkParts", () => {
  it("joins the words of the main store and marks the last one", () => {
    expect(wordmarkParts("Druk 3D", "druk")).toEqual(["druk", "", "3d"]);
  });

  it("separates the last word with a slash in the auto preset", () => {
    expect(wordmarkParts("Auto gadżety", "auto")).toEqual(["Auto", "/", "gadżety"]);
  });

  it("writes the toy store in lower case without a split", () => {
    expect(wordmarkParts("Zabawki Dla Dzieci", "zabawki")).toEqual(["zabawki dla dzieci", "", ""]);
  });

  it("keeps a one-word name whole", () => {
    expect(wordmarkParts("  Warsztat ", "druk")).toEqual(["Warsztat", "", ""]);
    expect(wordmarkParts("Warsztat", "auto")).toEqual(["Warsztat", "", ""]);
  });
});
