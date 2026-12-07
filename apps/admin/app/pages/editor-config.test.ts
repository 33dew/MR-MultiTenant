import { blockConfig } from "@multitenant/blocks";
import { describe, expect, it } from "vitest";

import type { AdminCategory, AdminProduct } from "~/lib/admin-data";

import { categoryOptions, editorConfig, productOptions, withMediaFields } from "./editor-config";

const tree: AdminCategory[] = [
  {
    id: 1,
    store_id: 2,
    parent_id: null,
    name: "Uchwyty",
    slug: "uchwyty",
    position: 0,
    description: null,
    meta_title: null,
    meta_description: null,
    children: [
      {
        id: 2,
        store_id: 2,
        parent_id: 1,
        name: "Magnetyczne",
        slug: "magnetyczne",
        position: 0,
        description: null,
        meta_title: null,
        meta_description: null,
      },
    ],
  },
];

function product(slug: string, overrides: Partial<AdminProduct> = {}): AdminProduct {
  return {
    id: slug.length,
    name: slug,
    slug,
    sku: slug.toUpperCase(),
    description: null,
    status: "active",
    price: { amount: 1000, currency: "PLN" },
    stock_quantity: 3,
    availability: "in_stock",
    stores: [{ id: 2, name: "Auto", slug: "auto", is_visible: true, position: 0 }],
    created_at: null,
    updated_at: null,
    ...overrides,
  } as AdminProduct;
}

describe("picker options", () => {
  it("labels categories with their path", () => {
    expect(categoryOptions(tree)).toEqual([
      { label: "Uchwyty", value: "uchwyty" },
      { label: "Uchwyty › Magnetyczne", value: "magnetyczne" },
    ]);
  });

  it("offers only active products visible in the store", () => {
    const options = productOptions(2, [
      product("b-widoczny"),
      product("a-widoczny"),
      product("szkic", { status: "draft" }),
      product("ukryty", {
        stores: [{ id: 2, name: "Auto", slug: "auto", is_visible: false, position: 0 }],
      }),
      product("obcy", {
        stores: [{ id: 1, name: "Druk", slug: "druk", is_visible: true, position: 0 }],
      }),
    ]);

    expect(options.map((option) => option.value)).toEqual(["a-widoczny", "b-widoczny"]);
  });
});

describe("editorConfig", () => {
  it("replaces the slug fields with selects and keeps the rest of the block config", () => {
    const config = editorConfig({
      categories: [{ label: "Uchwyty", value: "uchwyty" }],
      products: [{ label: "Uchwyt", value: "uchwyt" }],
    });
    const grid = config.components.ProductGrid.fields;

    expect(grid?.category).toMatchObject({
      type: "select",
      options: [{ value: "" }, { label: "Uchwyty", value: "uchwyty" }],
    });
    expect(grid?.products).toMatchObject({
      arrayFields: { product: { type: "select", options: [{ value: "" }, { value: "uchwyt" }] } },
    });
    expect(config.components.CategoryTiles.fields?.items).toMatchObject({
      arrayFields: { category: { type: "select" } },
    });
    expect(config.components.Hero.fields?.title).toBe(blockConfig.components.Hero.fields?.title);
    expect(config.components.Hero.render).toBe(blockConfig.components.Hero.render);
    expect(grid?.title).toBe(blockConfig.components.ProductGrid.fields?.title);
  });

  it("turns every image field into the media library picker", () => {
    const config = editorConfig({ categories: [], products: [] });

    expect(config.components.Hero.fields?.imageId).toMatchObject({
      type: "custom",
      label: "Zdjęcie",
    });
    expect(config.components.Gallery.fields?.items).toMatchObject({
      type: "array",
      arrayFields: { imageId: { type: "custom" }, caption: { type: "text" } },
    });
  });
});

describe("withMediaFields", () => {
  it("leaves fields that do not hold an image as they are", () => {
    const title = { type: "text", label: "Tytuł" } as const;
    const fields = withMediaFields({
      title,
      coverImageId: { type: "number", label: "Okładka" },
      imageAlt: { type: "text", label: "Opis" },
    });

    expect(fields.title).toBe(title);
    expect(fields.imageAlt).toMatchObject({ type: "text" });
    expect(fields.coverImageId).toMatchObject({ type: "custom", label: "Okładka" });
  });
});
