import { describe, expect, it } from "vitest";

import { isSameOrigin } from "./origin";

const url = new URL("http://sklep.test/wyloguj");

function post(headers: Record<string, string>): Request {
  return new Request(url, { method: "POST", headers });
}

describe("isSameOrigin", () => {
  it("accepts a form posted from the same origin", () => {
    expect(isSameOrigin(post({ Origin: "http://sklep.test" }), url)).toBe(true);
  });

  it.each<Record<string, string>>([
    { Origin: "http://evil.test" },
    { Origin: "http://inny.sklep.test" },
    { Origin: "https://sklep.test" },
    { Origin: "null" },
    { Referer: "http://evil.test/strona" },
    { "Sec-Fetch-Site": "cross-site" },
    { "Sec-Fetch-Site": "same-site" },
  ])("rejects %j", (headers) => {
    expect(isSameOrigin(post(headers), url)).toBe(false);
  });

  it("falls back to the referer and then to fetch metadata", () => {
    expect(isSameOrigin(post({ Referer: "http://sklep.test/konto" }), url)).toBe(true);
    expect(isSameOrigin(post({ "Sec-Fetch-Site": "same-origin" }), url)).toBe(true);
  });

  it("lets non-browser clients without any of these headers through", () => {
    expect(isSameOrigin(post({}), url)).toBe(true);
  });
});
