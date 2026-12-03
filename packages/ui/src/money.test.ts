import { describe, expect, it } from "vitest";

import { formatMoney, minorUnitDigits } from "./money";

const nbsp = (value: string) => value.replace(/ /g, " ");

describe("formatMoney", () => {
  it.each([
    [{ amount: 4500, currency: "PLN" }, "pl", nbsp("45,00 zł")],
    [{ amount: 123456, currency: "PLN" }, "pl", nbsp("1234,56 zł")],
    [{ amount: 0, currency: "PLN" }, "pl", nbsp("0,00 zł")],
    [{ amount: 1999, currency: "EUR" }, "de", nbsp("19,99 €")],
    [{ amount: 1999, currency: "USD" }, "en-US", "$19.99"],
    [{ amount: 1500, currency: "JPY" }, "ja", "￥1,500"],
  ])("formats %o in %s as %s", (money, locale, expected) => {
    expect(formatMoney(money, locale)).toBe(expected);
  });

  it("uses grouping for large amounts in Polish", () => {
    expect(formatMoney({ amount: 1234567, currency: "PLN" }, "pl")).toBe(nbsp("12 345,67 zł"));
  });
});

describe("minorUnitDigits", () => {
  it.each([
    ["PLN", 2],
    ["EUR", 2],
    ["JPY", 0],
  ])("knows %s has %i minor digits", (currency, digits) => {
    expect(minorUnitDigits(currency)).toBe(digits);
  });
});
