import { describe, expect, it } from "vitest";

import { isSafeLogoUrl } from "./logo-url";

describe("isSafeLogoUrl", () => {
  it.each(["/storage/stores/auto/logo.svg", "https://cdn.example.com/logo.png"])(
    "accepts %s",
    (url) => {
      expect(isSafeLogoUrl(url)).toBe(true);
    },
  );

  it.each([
    "//evil.example/logo.png",
    "http://example.com/logo.png",
    "javascript:alert(1)",
    "data:image/svg+xml,<svg/>",
    "/\\evil.example",
    "",
    null,
    42,
  ])("rejects %s", (url) => {
    expect(isSafeLogoUrl(url)).toBe(false);
  });
});
