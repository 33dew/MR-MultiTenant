import { describe, expect, it } from "vitest";

import { confirmedSnapshot, loadedSnapshot } from "./editor-snapshot";

describe("loadedSnapshot", () => {
  it("starts a page that is not saved yet at version 0 with the default title", () => {
    expect(loadedSnapshot(null, "home")).toEqual({ version: 0, title: "Strona główna" });
    expect(loadedSnapshot({ version: 4, title: "Start" }, "home")).toEqual({
      version: 4,
      title: "Start",
    });
  });
});

describe("confirmedSnapshot", () => {
  const snapshot = { version: 1, title: "Start" };

  it("moves to the version the API confirmed for a save or a publish", () => {
    expect(
      confirmedSnapshot(
        snapshot,
        { intent: "save", title: "Nowy" },
        { ok: true, intent: "save", version: 2 },
      ),
    ).toEqual({ version: 2, title: "Nowy" });
    expect(
      confirmedSnapshot(
        snapshot,
        { intent: "publish", title: "Start" },
        { ok: true, intent: "publish", version: 3 },
      ),
    ).toEqual({ version: 3, title: "Start" });
  });

  it("keeps the version the editor started from after a conflict", () => {
    expect(
      confirmedSnapshot(
        snapshot,
        { intent: "save", title: "Start" },
        {
          ok: false,
          intent: "save",
          reason: "page_changed",
          message: "Strona się zmieniła.",
          errors: {},
        },
      ),
    ).toBe(snapshot);
  });

  it("does not adopt the server version after an unpublish, which does not check versions", () => {
    expect(
      confirmedSnapshot(
        snapshot,
        { intent: "unpublish", title: "Start" },
        { ok: true, intent: "unpublish", version: 7 },
      ),
    ).toBe(snapshot);
  });

  it("ignores a result that does not belong to the submitted edit", () => {
    expect(confirmedSnapshot(snapshot, null, { ok: true, intent: "save", version: 5 })).toBe(
      snapshot,
    );
    expect(
      confirmedSnapshot(
        snapshot,
        { intent: "publish", title: "Start" },
        { ok: true, intent: "save", version: 5 },
      ),
    ).toBe(snapshot);
  });
});
