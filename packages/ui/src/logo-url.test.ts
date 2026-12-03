import { describe, expect, it } from "vitest";

import { isSafeLogoUrl } from "./logo-url";

describe("isSafeLogoUrl", () => {
  it.each([
    "/storage/stores/auto/logo.svg",
    "https://cdn.example.com/logo.png",
    "http://api.multitenant.localhost/storage/stores/auto/logo.svg",
    "HTTPS://CDN.EXAMPLE.COM/logo.png",
  ])("accepts %s", (url) => {
    expect(isSafeLogoUrl(url)).toBe(true);
  });

  it.each([
    "//evil.example/logo.png",
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "data:image/svg+xml,<svg/>",
    "blob:https://example.com/0f3c",
    "file:///etc/passwd",
    "ftp://example.com/logo.png",
    "/\\evil.example",
    "/\t/evil.example/logo.png",
    "/\n/evil.example/logo.png",
    "https://example.com\\@evil.example/logo.png",
    "https://cdn.example.com/logo .png",
    "logo.svg",
    "",
    null,
    42,
  ])("rejects %s", (url) => {
    expect(isSafeLogoUrl(url)).toBe(false);
  });
});
