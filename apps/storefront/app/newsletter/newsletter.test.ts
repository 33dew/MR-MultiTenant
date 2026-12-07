import {
  NEWSLETTER_HONEYPOT_FIELD,
  NEWSLETTER_PATH,
  NEWSLETTER_PRIVACY_HREF,
} from "@multitenant/blocks";
import { describe, expect, it } from "vitest";

import { LEGAL_PATHS } from "~/legal/legal";

import {
  NEWSLETTER_INLINE_FIELD,
  NEWSLETTER_ONE_CLICK_PATH,
  newsletterConsent,
  newsletterOptIn,
  newsletterReturnPath,
  newsletterToken,
  parseNewsletterSignup,
  readOneClickUnsubscribe,
} from "./newsletter";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
}

function post(referer: string | null): Request {
  return new Request("http://zabawki.multitenant.localhost/newsletter", {
    method: "POST",
    headers: referer === null ? {} : { Referer: referer },
  });
}

const url = new URL("http://zabawki.multitenant.localhost/newsletter");

describe("parseNewsletterSignup", () => {
  it("normalises the address and passes the honeypot through", () => {
    expect(
      parseNewsletterSignup(
        form({
          email: "  Anna@Example.COM ",
          [NEWSLETTER_HONEYPOT_FIELD]: "bot",
          [NEWSLETTER_INLINE_FIELD]: "1",
        }),
      ),
    ).toEqual({ ok: true, email: "anna@example.com", honeypot: "bot", inline: true });
  });

  it.each([
    ["", "Podaj adres e-mail."],
    ["anna@", "Podaj poprawny adres e-mail."],
    [`${"a".repeat(251)}@b.pl`, "Podaj poprawny adres e-mail."],
  ])("rejects %j", (email, error) => {
    expect(parseNewsletterSignup(form({ email }))).toEqual({
      ok: false,
      email,
      error,
      inline: false,
    });
  });
});

describe("newsletterReturnPath", () => {
  it("sends the shopper back to the page they signed up on", () => {
    expect(
      newsletterReturnPath(post("http://zabawki.multitenant.localhost/p/kostka?x=1"), url),
    ).toBe("/p/kostka?x=1");
  });

  it.each([
    null,
    "https://evil.example/p/kostka",
    "http://zabawki.multitenant.localhost/newsletter",
    "http://zabawki.multitenant.localhost//evil.example/p",
    "nie-adres",
  ])("falls back to the newsletter page for %j", (referer) => {
    expect(newsletterReturnPath(post(referer), url)).toBe(NEWSLETTER_PATH);
  });
});

describe("newsletterToken", () => {
  it("accepts confirmation and unsubscribe tokens", () => {
    expect(newsletterToken("AbC123")).toBe("AbC123");
    expect(newsletterToken(`12.${"a".repeat(64)}`)).toBe(`12.${"a".repeat(64)}`);
  });

  it.each([null, "", "a b", "<script>", "x".repeat(129)])("rejects %j", (value) => {
    expect(newsletterToken(value)).toBeNull();
  });
});

describe("readOneClickUnsubscribe", () => {
  const token = `12.${"a".repeat(64)}`;
  const oneClick = new URL(
    `http://zabawki.multitenant.localhost/newsletter/wypisz/jednym-kliknieciem?token=${token}`,
  );

  function request(method: string, body?: string): Request {
    return new Request(oneClick, {
      method,
      ...(body === undefined
        ? {}
        : { body, headers: { "Content-Type": "application/x-www-form-urlencoded" } }),
    });
  }

  it("unsubscribes on a POST with the one-click field from RFC 8058", async () => {
    await expect(
      readOneClickUnsubscribe(request("POST", "List-Unsubscribe=One-Click"), oneClick),
    ).resolves.toEqual({ ok: true, token });
  });

  it("refuses an empty POST", async () => {
    await expect(readOneClickUnsubscribe(request("POST"), oneClick)).resolves.toEqual({
      ok: false,
      status: 400,
    });
    await expect(
      readOneClickUnsubscribe(request("POST", "List-Unsubscribe=Yes"), oneClick),
    ).resolves.toEqual({ ok: false, status: 400 });
  });

  it("refuses any other method", async () => {
    await expect(
      readOneClickUnsubscribe(request("PUT", "List-Unsubscribe=One-Click"), oneClick),
    ).resolves.toEqual({ ok: false, status: 405 });
  });

  it("refuses a link without a valid token", async () => {
    await expect(
      readOneClickUnsubscribe(
        request("POST", "List-Unsubscribe=One-Click"),
        new URL("http://zabawki.multitenant.localhost/newsletter/wypisz/jednym-kliknieciem"),
      ),
    ).resolves.toEqual({ ok: false, status: 404 });
  });
});

describe("newsletter opt-in", () => {
  it("is off unless the box is ticked and then sends the consent text", () => {
    expect(newsletterOptIn(form({}))).toBe(false);
    expect(newsletterOptIn(form({ newsletter: "on" }))).toBe(true);
    expect(newsletterConsent(false)).toEqual({});
    expect(newsletterConsent(true)).toEqual({ newsletter_consent: true });
  });
});

describe("newsletter paths", () => {
  it("matches the links the API puts in its mails and the privacy policy page", () => {
    expect(NEWSLETTER_ONE_CLICK_PATH).toBe("/newsletter/wypisz/jednym-kliknieciem");
    expect(NEWSLETTER_PRIVACY_HREF).toBe(LEGAL_PATHS.privacy);
  });
});
