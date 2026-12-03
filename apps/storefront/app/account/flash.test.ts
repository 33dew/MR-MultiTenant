import { describe, expect, it } from "vitest";

import { parseFlash } from "./flash";

describe("parseFlash", () => {
  it("accepts a known tone with a message", () => {
    expect(parseFlash({ tone: "success", message: "Zalogowano." })).toEqual({
      tone: "success",
      message: "Zalogowano.",
    });
  });

  it.each([null, "tekst", { tone: "info", message: "x" }, { tone: "danger", message: "" }, {}])(
    "ignores %j",
    (value) => {
      expect(parseFlash(value)).toBeNull();
    },
  );
});
