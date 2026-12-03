import { describe, expect, it } from "vitest";

import { storeHostFromRequest } from "./host";

const host = (url: string) => storeHostFromRequest(new Request(url));

describe("storeHostFromRequest", () => {
  it.each([
    ["http://multitenant.localhost/", "multitenant.localhost"],
    ["http://auto.multitenant.localhost/produkty?strona=2", "auto.multitenant.localhost"],
    ["http://zabawki.multitenant.localhost:8080/", "zabawki.multitenant.localhost"],
    ["http://Auto.MultiTenant.LOCALHOST/", "auto.multitenant.localhost"],
    ["http://auto.multitenant.localhost./", "auto.multitenant.localhost"],
    ["https://sklep.example.com/koszyk", "sklep.example.com"],
    ["http://zażółć.example.com/", "xn--za-6ja4f8n1l.example.com"],
  ])("resolves %s to %s", (url, expected) => {
    expect(host(url)).toBe(expected);
  });
});
