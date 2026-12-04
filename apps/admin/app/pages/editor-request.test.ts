import { describe, expect, it } from "vitest";

import { parseEditorRequest, titleError } from "./editor-request";

const hero = { type: "Hero", props: { id: "hero-1", title: "Nowości" } };

describe("parseEditorRequest", () => {
  it("reads the intent, version, title and a normalized document", () => {
    const parsed = parseEditorRequest({
      intent: "publish",
      title: "  Strona główna ",
      version: 3,
      dirty: true,
      data: { root: { props: {} }, content: [hero, { type: "Banner", props: { id: "banner-1" } }] },
    });

    expect(parsed).toMatchObject({
      intent: "publish",
      title: "Strona główna",
      version: 3,
      dirty: true,
    });
    expect(parsed?.data.content.map((block) => block.type)).toEqual(["Hero", "Banner"]);
    expect(parsed?.data.content[0]?.props).toMatchObject({ id: "hero-1", title: "Nowości" });
  });

  it("rejects unknown intents and versions that are not whole non-negative numbers", () => {
    const data = { root: { props: {} }, content: [] };

    expect(parseEditorRequest({ intent: "delete", version: 1, data })).toBeNull();
    expect(parseEditorRequest({ intent: "save", version: -1, data })).toBeNull();
    expect(parseEditorRequest({ intent: "save", version: 1.5, data })).toBeNull();
    expect(parseEditorRequest({ intent: "save", version: "1", data })).toBeNull();
    expect(parseEditorRequest(null)).toBeNull();
  });

  it("treats a missing dirty flag as no unsaved changes", () => {
    expect(parseEditorRequest({ intent: "save", version: 0, data: { content: [] } })?.dirty).toBe(
      false,
    );
  });

  it("accepts an explicitly empty page", () => {
    expect(
      parseEditorRequest({ intent: "save", version: 2, data: { root: { props: {} }, content: [] } })
        ?.data,
    ).toEqual({ root: { props: {} }, content: [] });
  });

  it.each([
    ["no document", undefined],
    ["a document that is not an object", "[]"],
    ["a document without content", { root: { props: {} } }],
    ["content that is not a list", { content: { 0: hero } }],
    ["a root that is not an object", { root: [], content: [] }],
    ["a block that is not an object", { content: [hero, "Hero"] }],
    ["an unknown block type", { content: [hero, { type: "Unknown", props: { id: "x" } }] }],
    ["a block without props", { content: [{ type: "Hero" }] }],
    ["a block without an id", { content: [{ type: "Hero", props: { title: "Bez id" } }] }],
    ["blocks with the same id", { content: [hero, hero] }],
  ])("rejects %s instead of saving an empty page", (_case, data) => {
    expect(parseEditorRequest({ intent: "save", version: 2, dirty: true, data })).toBeNull();
  });
});

describe("titleError", () => {
  it("requires a title of at most 255 characters", () => {
    expect(titleError("")).toBe("Podaj tytuł strony.");
    expect(titleError("a".repeat(256))).toContain("255");
    expect(titleError("Strona główna")).toBeNull();
  });
});
