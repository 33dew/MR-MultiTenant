import { describe, expect, it } from "vitest";

import {
  deleteConfirmed,
  formatPriceInput,
  parseCategoryForm,
  parsePrice,
  parseProductForm,
  parseStoreForm,
} from "./forms";

function form(entries: Array<[string, string]>): FormData {
  const data = new FormData();

  for (const [name, value] of entries) {
    data.append(name, value);
  }

  return data;
}

describe("parsePrice", () => {
  it.each([
    ["49,99", 4999],
    ["49.9", 4990],
    ["49", 4900],
    ["0", 0],
    [" 1 234,50 ", 123450],
    ["1 234,5 zł", 123450],
  ])("reads %j as %i minor units", (value, expected) => {
    expect(parsePrice(value)).toBe(expected);
  });

  it.each(["", "abc", "-1", "1,999", "1.2.3", "1,", ",50", "1e3"])("rejects %j", (value) => {
    expect(parsePrice(value)).toBeNull();
  });
});

describe("formatPriceInput", () => {
  it.each([
    [4999, "49,99"],
    [4900, "49,00"],
    [5, "0,05"],
    [123450, "1234,50"],
  ])("formats %i as %s", (amount, expected) => {
    expect(formatPriceInput(amount)).toBe(expected);
    expect(parsePrice(expected)).toBe(amount);
  });
});

describe("parseStoreForm", () => {
  it("builds the API payload with the chosen primary domain", () => {
    const payload = parseStoreForm(
      form([
        ["name", " Ogród "],
        ["slug", "ogrod"],
        ["currency", "PLN"],
        ["locale", "pl"],
        ["order_number_prefix", "ogr"],
        ["is_active", "on"],
        ["accent", "#1F7A4D"],
        ["accent_dark", ""],
        ["preset", "zabawki"],
        ["domain_host", "Ogrod.Example.com"],
        ["domain_host", "ogrod.multitenant.localhost"],
        ["primary_domain", "1"],
      ]),
    );

    expect(payload).toEqual({
      name: "Ogród",
      slug: "ogrod",
      currency: "PLN",
      locale: "pl",
      order_number_prefix: "OGR",
      is_active: true,
      is_primary: false,
      theme: { accent: "#1f7a4d", accent_dark: null, preset: "zabawki" },
      domains: [
        { host: "ogrod.example.com", is_primary: false },
        { host: "ogrod.multitenant.localhost", is_primary: true },
      ],
    });
  });

  it("leaves an unsupported currency to the API default", () => {
    expect(parseStoreForm(form([["currency", "EUR"]])).currency).toBeUndefined();
  });

  it("leaves an unknown preset to the API default", () => {
    expect(parseStoreForm(form([["preset", "lego"]])).theme?.preset).toBeUndefined();
  });
});

describe("parseProductForm", () => {
  const base: Array<[string, string]> = [
    ["name", "Lampa"],
    ["slug", ""],
    ["sku", "LAMP-1"],
    ["description", "  "],
    ["status", "active"],
    ["price", "129,90"],
  ];

  it("builds the payload with store assignments and categories", () => {
    const result = parseProductForm(
      form([
        ...base,
        ["stock_mode", "tracked"],
        ["stock_quantity", "12"],
        ["store_ids", "1"],
        ["store_visible_1", "on"],
        ["store_position_1", "3"],
        ["store_ids", "3"],
        ["store_position_3", ""],
        ["category_ids", "5"],
        ["category_ids", "9"],
      ]),
    );

    expect(result).toEqual({
      ok: true,
      payload: {
        name: "Lampa",
        slug: undefined,
        sku: "LAMP-1",
        description: null,
        status: "active",
        price: 12990,
        stock_quantity: 12,
        stores: [
          { id: 1, is_visible: true, position: 3 },
          { id: 3, is_visible: false, position: 0 },
        ],
        category_ids: [5, 9],
      },
    });
  });

  it("rejects an out-of-range store position", () => {
    const result = parseProductForm(
      form([
        ...base,
        ["stock_mode", "made_to_order"],
        ["store_ids", "2"],
        ["store_position_2", "1000001"],
      ]),
    );

    expect(result).toEqual({
      ok: false,
      errors: { store_position_2: "Pozycja musi być liczbą od 0 do 1000000." },
    });
  });

  it("sends no stock for made-to-order products", () => {
    const result = parseProductForm(
      form([...base, ["stock_mode", "made_to_order"], ["stock_quantity", "oops"]]),
    );

    expect(result).toMatchObject({ ok: true, payload: { stock_quantity: null } });
  });

  it("reports an unreadable price and stock", () => {
    const result = parseProductForm(
      form([
        ...base.filter(([name]) => name !== "price"),
        ["price", "dużo"],
        ["stock_mode", "tracked"],
        ["stock_quantity", "-2"],
      ]),
    );

    expect(result.ok).toBe(false);
    expect(result.ok ? {} : Object.keys(result.errors)).toEqual(["price", "stock_quantity"]);
  });
});

describe("parseCategoryForm", () => {
  it("rejects a position the API would refuse instead of saving zero", () => {
    expect(
      parseCategoryForm(
        form([
          ["name", "Mosty"],
          ["position", "1000000000"],
        ]),
      ),
    ).toEqual({ ok: false, errors: { position: "Pozycja musi być liczbą od 0 do 1000000." } });
  });

  it("reads a subcategory", () => {
    expect(
      parseCategoryForm(
        form([
          ["name", "Mosty"],
          ["slug", "mosty"],
          ["parent_id", "3"],
          ["position", "2"],
        ]),
      ),
    ).toEqual({ ok: true, payload: { name: "Mosty", slug: "mosty", parent_id: 3, position: 2 } });
  });

  it("reads a top-level category with defaults", () => {
    expect(
      parseCategoryForm(
        form([
          ["name", "Mosty"],
          ["slug", ""],
          ["parent_id", ""],
          ["position", ""],
        ]),
      ),
    ).toEqual({
      ok: true,
      payload: { name: "Mosty", slug: undefined, parent_id: null, position: 0 },
    });
  });
});

describe("deleteConfirmed", () => {
  it("requires the explicit confirmation field", () => {
    expect(
      deleteConfirmed(
        form([
          ["intent", "delete"],
          ["confirmed", "yes"],
        ]),
      ),
    ).toBe(true);
    expect(deleteConfirmed(form([["intent", "delete"]]))).toBe(false);
  });
});
