import { describe, expect, it } from "vitest";

import { collectCrumbs, crumbs, section } from "./crumbs";

describe("collectCrumbs", () => {
  it("joins the crumbs of every match and makes the last one current", () => {
    const detail = crumbs<{ number: string }>((data) => [
      { label: "Zamówienia", href: "/orders" },
      { label: data.number, href: "/orders/1" },
    ]);

    expect(
      collectCrumbs([
        { handle: undefined, loaderData: {} },
        { handle: detail, loaderData: { number: "DR-1" } },
      ]),
    ).toEqual([{ label: "Zamówienia", href: "/orders" }, { label: "DR-1" }]);
  });

  it("skips crumbs that need data when the route has none", () => {
    const detail = crumbs<{ number: string }>((data) => [{ label: data.number }]);

    expect(collectCrumbs([{ handle: detail, loaderData: undefined }])).toEqual([]);
  });

  it("ignores handles without crumbs", () => {
    expect(
      collectCrumbs([
        { handle: { other: true }, loaderData: null },
        { handle: section("Klienci", "/customers"), loaderData: null },
      ]),
    ).toEqual([{ label: "Klienci" }]);
  });
});
