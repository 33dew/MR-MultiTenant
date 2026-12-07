import {
  emptyBlockData,
  NEWSLETTER_CONSENT_TEXT,
  normalizePage,
  PageRender,
} from "@multitenant/blocks";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

function render(props: Record<string, unknown>): string {
  const page = normalizePage({ root: { props: {} }, content: [{ type: "Newsletter", props }] });

  return renderToString(createElement(PageRender, { page, data: emptyBlockData }));
}

describe("newsletter block", () => {
  it("renders a plain form that posts to the newsletter page without JavaScript", () => {
    const html = render({ id: "news", title: "Bądź na bieżąco", buttonLabel: "Chcę wiedzieć" });

    expect(html).toMatch(/<form[^>]*action="\/newsletter" method="post"/);
    expect(html).toContain('type="email"');
    expect(html).toContain('name="email"');
    expect(html).toContain("Bądź na bieżąco");
    expect(html).toContain("Chcę wiedzieć");
    expect(html).toContain(NEWSLETTER_CONSENT_TEXT);
    expect(html).toContain('href="/polityka-prywatnosci"');
  });

  it("hides the honeypot from people and assistive technology", () => {
    const html = render({ id: "news" });

    expect(html).toMatch(
      /<div aria-hidden="true"[^>]*><label>Zostaw to pole puste<input[^>]*tabindex="-1"[^>]*name="website"/,
    );
  });
});
