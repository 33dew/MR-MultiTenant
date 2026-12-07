import { type BlockProps, blockConfig, isMediaField } from "@multitenant/blocks";
import type { Config, Field, Fields } from "@puckeditor/core";

import { type AdminCategory, type AdminProduct, flattenCategories } from "~/lib/admin-data";
import { mediaField } from "~/media/media-field";

export interface PickerOption {
  label: string;
  value: string;
}

export interface PickerOptions {
  categories: PickerOption[];
  products: PickerOption[];
}

export function categoryOptions(tree: readonly AdminCategory[]): PickerOption[] {
  return flattenCategories(tree).map(({ category, path }) => ({
    label: path.join(" › "),
    value: category.slug,
  }));
}

export function productOptions(storeId: number, products: readonly AdminProduct[]): PickerOption[] {
  return products
    .filter(
      (product) =>
        product.status === "active" &&
        (product.stores ?? []).some((store) => store.id === storeId && store.is_visible),
    )
    .map((product) => ({ label: `${product.name} · ${product.sku}`, value: product.slug }))
    .sort((a, b) => a.label.localeCompare(b.label, "pl"));
}

function select(label: string, empty: string, options: readonly PickerOption[]) {
  return {
    type: "select",
    label,
    options: [{ label: empty, value: "" }, ...options],
  } as const;
}

function withMediaField(key: string, field: Field): Field {
  if (isMediaField(key)) {
    return mediaField(field.label ?? "Zdjęcie") as Field;
  }

  if (field.type === "array") {
    return { ...field, arrayFields: withMediaFields(field.arrayFields) };
  }

  return field;
}

export function withMediaFields<T extends Record<string, Field>>(fields: T): T {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => [key, withMediaField(key, field)]),
  ) as T;
}

function withMediaPicker<C extends { fields?: unknown }>(component: C): C {
  return component.fields === undefined
    ? component
    : { ...component, fields: withMediaFields(component.fields as Record<string, Field>) };
}

export function withMediaPickers<C extends Record<string, { fields?: unknown }>>(components: C): C {
  return Object.fromEntries(
    Object.entries(components).map(([type, component]) => [type, withMediaPicker(component)]),
  ) as C;
}

export function editorConfig({ categories, products }: PickerOptions): Config<BlockProps> {
  const { CategoryTiles, ProductGrid } = blockConfig.components;

  if (CategoryTiles.fields === undefined || ProductGrid.fields === undefined) {
    throw new Error("Block config without fields.");
  }

  const tilesFields: Fields<BlockProps["CategoryTiles"]> = {
    ...CategoryTiles.fields,
    items: {
      type: "array",
      label: "Kategorie (puste: wszystkie główne)",
      arrayFields: {
        category: select("Kategoria", "— wybierz kategorię —", categories),
        description: { type: "text", label: "Opis" },
      },
      defaultItemProps: { category: "", description: "" },
      getItemSummary: (item) =>
        categories.find((option) => option.value === item.category)?.label ??
        (item.category || "Kategoria"),
    },
  };
  const gridFields: Fields<BlockProps["ProductGrid"]> = {
    ...ProductGrid.fields,
    category: select("Kategoria (dla źródła „Z kategorii”)", "— wybierz kategorię —", categories),
    products: {
      type: "array",
      label: "Produkty (dla źródła „Wybrane produkty”)",
      arrayFields: { product: select("Produkt", "— wybierz produkt —", products) },
      defaultItemProps: { product: "" },
      getItemSummary: (item) =>
        products.find((option) => option.value === item.product)?.label ??
        (item.product || "Produkt"),
    },
  };

  const components = {
    ...blockConfig.components,
    CategoryTiles: { ...CategoryTiles, fields: tilesFields },
    ProductGrid: { ...ProductGrid, fields: gridFields },
  };

  return {
    ...blockConfig,
    root: { fields: {} },
    components: withMediaPickers(components),
  };
}
