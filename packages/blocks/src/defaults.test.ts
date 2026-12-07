import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { blockConfig, blockTypes } from "./config";
import { defaultHomePage } from "./default-pages";
import { blockDefaults, normalizePage } from "./defaults";

describe("normalizePage", () => {
  it("drops unknown types, blocks without an id and duplicate ids", () => {
    const page = normalizePage({
      root: { props: {} },
      content: [
        { type: "Hero", props: { id: "hero", title: "Witaj" } },
        { type: "Carousel", props: { id: "carousel" } },
        { type: "Banner", props: { title: "Bez id" } },
        { type: "Banner", props: { id: "hero", title: "Ten sam id" } },
        "Hero",
      ],
    });

    expect(page.content.map((block) => block.props.id)).toEqual(["hero"]);
  });

  it("fills missing props and replaces values of the wrong shape with defaults", () => {
    const page = normalizePage({
      content: [
        {
          type: "Hero",
          props: { id: "hero", title: 42, tone: "neon", lead: "Wstęp", extra: "ignored" },
        },
      ],
    });

    expect(page.content[0]).toEqual({
      type: "Hero",
      props: { ...blockDefaults.Hero, id: "hero", lead: "Wstęp" },
    });
  });

  it("keeps only objects with text fields inside lists", () => {
    const page = normalizePage({
      content: [
        {
          type: "UspBar",
          props: { id: "usp", items: [{ title: "Szybko", text: 3 }, "tekst", null] },
        },
      ],
    });

    expect(page.content[0]?.props).toEqual({ id: "usp", items: [{ title: "Szybko" }] });
  });

  it("keeps a newsletter block and falls back to the default tone", () => {
    const page = normalizePage({
      content: [
        { type: "Newsletter", props: { id: "news", title: "Bądź na bieżąco", tone: "neon" } },
      ],
    });

    expect(page.content[0]).toEqual({
      type: "Newsletter",
      props: { ...blockDefaults.Newsletter, id: "news", title: "Bądź na bieżąco" },
    });
  });

  it("returns an empty page for anything that is not a page", () => {
    expect(normalizePage(null)).toEqual({ root: { props: {} }, content: [] });
    expect(normalizePage({ content: "Hero" })).toEqual({ root: { props: {} }, content: [] });
  });
});

describe("block config", () => {
  it("lists the same block types as the API whitelist", () => {
    const source = readFileSync(
      new URL("../../../apps/api/app/Enums/PageBlockType.php", import.meta.url),
      "utf8",
    );
    const apiTypes = [...source.matchAll(/case \w+ = '(\w+)';/g)].map((match) => match[1]);

    expect([...blockTypes].sort()).toEqual(apiTypes.sort());
  });

  it("uses the shared defaults in the editor", () => {
    for (const type of blockTypes) {
      expect(blockConfig.components[type].defaultProps).toBe(blockDefaults[type]);
    }
  });
});

describe("defaultHomePage", () => {
  it.each(["druk", "auto", "zabawki"] as const)("builds a valid %s home page", (preset) => {
    const page = defaultHomePage(preset);

    expect(page.content.length).toBeGreaterThan(0);
    expect(normalizePage(page)).toEqual(page);
  });
});

describe("normalizePage images", () => {
  it("keeps positive integer image ids and turns anything else into null", () => {
    const page = normalizePage({
      content: [
        { type: "Hero", props: { id: "a", imageId: 12 } },
        { type: "Hero", props: { id: "b", imageId: "12" } },
        { type: "Hero", props: { id: "c", imageId: 1.5 } },
        { type: "Hero", props: { id: "d" } },
      ],
    });

    expect(page.content.map((block) => (block.props as { imageId: unknown }).imageId)).toEqual([
      12,
      null,
      null,
      null,
    ]);
  });

  it("keeps image ids inside gallery items next to their texts", () => {
    const page = normalizePage({
      content: [
        {
          type: "Gallery",
          props: {
            id: "g",
            layout: "slideshow",
            items: [
              { imageId: 3, alt: "Smok", caption: 7 },
              { imageId: "x", alt: "", caption: "Podpis" },
            ],
          },
        },
      ],
    });

    expect(page.content[0]?.props).toEqual({
      id: "g",
      title: "",
      layout: "grid",
      items: [
        { imageId: 3, alt: "Smok" },
        { imageId: null, alt: "", caption: "Podpis" },
      ],
    });
  });
});
