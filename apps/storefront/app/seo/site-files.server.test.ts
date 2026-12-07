import { describe, expect, it } from "vitest";

import { entityTag, textFile } from "./site-files.server";

describe("textFile", () => {
  it("asks caches to revalidate and answers 304 for an unchanged file", async () => {
    const first = textFile(
      new Request("http://shop.test/robots.txt"),
      "User-agent: *\n",
      "text/plain",
    );
    const etag = entityTag("User-agent: *\n");

    expect(first.status).toBe(200);
    expect(first.headers.get("Cache-Control")).toBe("public, no-cache");
    expect(first.headers.get("ETag")).toBe(etag);
    expect(first.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(await first.text()).toBe("User-agent: *\n");

    const again = textFile(
      new Request("http://shop.test/robots.txt", { headers: { "If-None-Match": `W/${etag}` } }),
      "User-agent: *\n",
      "text/plain",
    );

    expect(again.status).toBe(304);
    expect(await again.text()).toBe("");

    const changed = textFile(
      new Request("http://shop.test/robots.txt", { headers: { "If-None-Match": etag } }),
      "User-agent: *\nDisallow: /koszyk\n",
      "text/plain",
    );

    expect(changed.status).toBe(200);
  });
});
