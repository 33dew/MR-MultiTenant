import { describe, expect, it } from "vitest";

import { createFlashCookie, createTokenSessionStorage } from "./token-session";

const options = { name: "__test", secret: "s3cret", purpose: "test", maxAge: 3600 };
const token = "7|abcdefghijklmnopqrstuvwxyz";

function requestWith(setCookie: string): Request {
  const pair = setCookie.split(";", 1)[0] ?? "";

  return new Request("http://shop.test/", { headers: { Cookie: pair } });
}

describe("createTokenSessionStorage", () => {
  const storage = createTokenSessionStorage<string>({ ...options, secure: true });

  it("starts signed out", async () => {
    const session = await storage.sessionFrom(new Request("http://shop.test/"));

    expect(storage.tokenOf(session)).toBeNull();
  });

  it("keeps the token sealed in an httpOnly, lax, secure cookie", async () => {
    const session = await storage.sessionFrom(new Request("http://shop.test/"));
    storage.signIn(session, token);
    const cookie = await storage.commitSession(session);

    expect(cookie).toMatch(/^__Host-__test=/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");
    expect(cookie).not.toContain("Domain=");
    expect(decodeURIComponent(cookie)).not.toContain("abcdefghij");

    const restored = await storage.sessionFrom(requestWith(cookie));
    expect(storage.tokenOf(restored)).toBe(token);
  });

  it("ignores a cookie signed with another secret", async () => {
    const session = await storage.sessionFrom(new Request("http://shop.test/"));
    storage.signIn(session, token);
    const cookie = await storage.commitSession(session);
    const other = createTokenSessionStorage<string>({ ...options, secret: "other" });

    expect(other.tokenOf(await other.sessionFrom(requestWith(cookie)))).toBeNull();
  });

  it("does not open a token sealed for another purpose", async () => {
    const shop = createTokenSessionStorage<string>({ ...options, purpose: "shop" });
    const admin = createTokenSessionStorage<string>({ ...options, purpose: "admin" });
    const session = await shop.sessionFrom(new Request("http://shop.test/"));
    shop.signIn(session, token);

    expect(
      admin.tokenOf(await admin.sessionFrom(requestWith(await shop.commitSession(session)))),
    ).toBeNull();
  });

  it("expires the cookie on sign out", async () => {
    const session = await storage.sessionFrom(new Request("http://shop.test/"));

    expect(await storage.destroySession(session)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("binds the token to the audience it was issued for", async () => {
    const session = await storage.sessionFrom(new Request("http://shop.test/"));
    storage.signIn(session, token, "sklep-a.test");
    const restored = await storage.sessionFrom(requestWith(await storage.commitSession(session)));

    expect(storage.tokenOf(restored, "sklep-a.test")).toBe(token);
    expect(storage.tokenOf(restored, "sklep-b.test")).toBeNull();
  });

  it("uses a plain cookie name without the secure flag", async () => {
    const local = createTokenSessionStorage<string>({ ...options, secure: false });
    const session = await local.sessionFrom(new Request("http://shop.test/"));
    local.signIn(session, token);

    expect(await local.commitSession(session)).toMatch(/^__test=/);
  });
});

describe("createFlashCookie", () => {
  const storage = createTokenSessionStorage<string>({ ...options, secure: false });
  const flash = createFlashCookie<string>(storage, "__test_flash", (value) =>
    typeof value === "string" ? value : null,
  );

  it("round-trips a short-lived message", async () => {
    const cookie = await flash.commit("Zapisano.");

    expect(cookie).toContain("Max-Age=60");
    expect(await flash.read(requestWith(cookie))).toBe("Zapisano.");
  });

  it("clears the message", async () => {
    expect(await flash.commit(null)).toContain("Max-Age=0");
    expect(await flash.read(new Request("http://shop.test/"))).toBeNull();
  });

  it("rejects a value that does not pass the parser", async () => {
    const numbers = createFlashCookie<string>(storage, "__test_flash", () => null);

    expect(await numbers.read(requestWith(await flash.commit("Zapisano.")))).toBeNull();
  });
});
